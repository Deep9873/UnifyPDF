import { UserStatus } from "@/lib/db/enums";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyJwt } from "@/lib/auth/jwt";
import { resolveEffectiveProExpiry } from "@/lib/subscription/pro-expiry";

export type SessionUser = {
  id: string;
  email: string;
  name: string | null;
  plan: "FREE" | "PRO";
  proExpiresAt: Date | null;
  adminRole: string;
  dailyUses: number;
  dailyResetAt: Date;
  forceLogoutAt: Date | null;
  status: UserStatus;
  lastLoginAt: Date | null;
};

export type SessionAuthResult =
  | { ok: true; user: SessionUser; token: string; sessionId: string }
  | {
      ok: false;
      reason:
        | "missing_token"
        | "invalid_token"
        | "session_not_found"
        | "session_revoked"
        | "session_expired"
        | "force_logged_out"
        | "inactive_user"
        | "session_unavailable";
    };

const requestSessionCache = new WeakMap<NextRequest, Promise<SessionAuthResult>>();

export async function getUserFromSession(req: NextRequest): Promise<SessionAuthResult> {
  const cached = requestSessionCache.get(req);
  if (cached) {
    return cached;
  }

  const sessionPromise = (async (): Promise<SessionAuthResult> => {
  const token = req.cookies.get("token")?.value;
  if (!token) {
    return { ok: false, reason: "missing_token" };
  }

  const payload = verifyJwt(token);
  if (!payload?.userId) {
    return { ok: false, reason: "invalid_token" };
  }

  try {
    const session = await prisma.session.findUnique({
      where: { token },
      select: {
        id: true,
        createdAt: true,
        expiresAt: true,
        revokedAt: true,
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            plan: true,
            proExpiresAt: true,
            adminRole: true,
            dailyUses: true,
            dailyResetAt: true,
            forceLogoutAt: true,
            status: true,
            lastLoginAt: true,
          },
        },
      },
    });

    if (!session?.user) {
      return { ok: false, reason: "session_not_found" };
    }

    if (session.revokedAt) {
      return { ok: false, reason: "session_revoked" };
    }

    if (session.expiresAt.getTime() <= Date.now()) {
      return { ok: false, reason: "session_expired" };
    }

    if (
      session.user.forceLogoutAt &&
      session.createdAt.getTime() <= session.user.forceLogoutAt.getTime()
    ) {
      return { ok: false, reason: "force_logged_out" };
    }

    if (session.user.status !== UserStatus.ACTIVE) {
      return { ok: false, reason: "inactive_user" };
    }

    let effectivePlan = session.user.plan;
    let effectiveProExpiresAt = session.user.proExpiresAt;
    if (session.user.plan === "PRO") {
      const nowMs = Date.now();
      const originalMs = session.user.proExpiresAt?.getTime() ?? null;
      const resolvedExpiry = await resolveEffectiveProExpiry(
        session.user.id,
        session.user.proExpiresAt
      );
      const resolvedMs = resolvedExpiry?.getTime() ?? null;

      if (resolvedMs !== originalMs) {
        try {
          await prisma.user.update({
            where: { id: session.user.id },
            data: { plan: "PRO", proExpiresAt: resolvedExpiry },
          });
        } catch {
          // Do not block auth flow on sync failure.
        }
      }

      effectiveProExpiresAt = resolvedExpiry;

      if (resolvedExpiry && resolvedExpiry.getTime() <= nowMs) {
        try {
          const downgraded = await prisma.user.update({
            where: { id: session.user.id },
            data: { plan: "FREE", proExpiresAt: null },
            select: { plan: true, proExpiresAt: true },
          });
          effectivePlan = downgraded.plan;
          effectiveProExpiresAt = downgraded.proExpiresAt;
        } catch {
          effectivePlan = "FREE";
          effectiveProExpiresAt = null;
        }
      }
    }

    return {
      ok: true,
      token,
      sessionId: session.id,
      user: {
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
        plan: effectivePlan,
        proExpiresAt: effectiveProExpiresAt,
        adminRole: String(session.user.adminRole),
        dailyUses: session.user.dailyUses,
        dailyResetAt: session.user.dailyResetAt,
        forceLogoutAt: session.user.forceLogoutAt,
        status: session.user.status,
        lastLoginAt: session.user.lastLoginAt,
      },
    };
  } catch (error) {
    console.error("Session lookup error:", error);
    return { ok: false, reason: "session_unavailable" };
  }
  })();

  requestSessionCache.set(req, sessionPromise);
  return sessionPromise;
}
