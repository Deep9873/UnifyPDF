import { NextRequest, NextResponse } from "next/server";
import { Plan, UserStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { withAdminAuth } from "@/lib/admin/api";
import { ADMIN_PERMISSIONS } from "@/lib/admin/permissions";
import { createAuditLog } from "@/lib/admin/audit";
import { signJwt } from "@/lib/auth/jwt";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.usersWrite, async (actor) => {
    const { id } = await params;
    const body = await req.json().catch(() => null);
    const action = String(body?.action || "");

    if (!action) {
      return NextResponse.json({ error: "action is required." }, { status: 400 });
    }

    let result: Record<string, unknown> = {};

    switch (action) {
      case "upgrade_plan":
      case "downgrade_plan": {
        const plan = action === "upgrade_plan" ? Plan.PRO : Plan.FREE;
        const durationDaysRaw = Number(body?.durationDays ?? 30);
        const durationDays = Number.isFinite(durationDaysRaw)
          ? Math.max(1, Math.min(3650, Math.floor(durationDaysRaw)))
          : 30;
        const proExpiresAt =
          plan === Plan.PRO ? new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000) : null;
        const updated = await prisma.user.update({
          where: { id },
          data: { plan, proExpiresAt },
        });
        result = { plan: updated.plan, proExpiresAt: updated.proExpiresAt };
        break;
      }
      case "suspend":
      case "ban":
      case "activate": {
        const status =
          action === "suspend"
            ? UserStatus.SUSPENDED
            : action === "ban"
            ? UserStatus.BANNED
            : UserStatus.ACTIVE;
        const updated = await prisma.user.update({
          where: { id },
          data: { status },
        });
        result = { status: updated.status };
        break;
      }
      case "force_logout_all": {
        const now = new Date();
        await prisma.$transaction([
          prisma.user.update({ where: { id }, data: { forceLogoutAt: now } }),
          prisma.session.updateMany({ where: { userId: id }, data: { revokedAt: now } }),
        ]);
        result = { revoked: true };
        break;
      }
      case "reset_password": {
        // In production, enqueue secure reset flow through email provider.
        result = { resetTriggered: true };
        break;
      }
      case "impersonate": {
        const target = await prisma.user.findUnique({
          where: { id },
          select: { id: true, email: true, adminRole: true, plan: true },
        });
        if (!target) {
          return NextResponse.json({ error: "User not found." }, { status: 404 });
        }
        const token = signJwt({
          userId: target.id,
          email: target.email,
          role: String(target.adminRole),
          plan: target.plan,
        });
        const response = NextResponse.json({
          impersonating: target.id,
          warning: "Impersonation token issued. Use only for support workflows.",
        });
        const isHttps =
          req.nextUrl.protocol === "https:" ||
          req.headers.get("x-forwarded-proto") === "https";
        response.cookies.set("token", token, {
          httpOnly: true,
          sameSite: "lax",
          secure: isHttps,
          path: "/",
          maxAge: 60 * 60,
        });
        await createAuditLog({
          actorId: actor.id,
          targetUserId: target.id,
          action: "admin.user.impersonate",
          entity: "User",
          entityId: target.id,
          req,
        });
        return response;
      }
      case "export_gdpr": {
        const user = await prisma.user.findUnique({
          where: { id },
          include: {
            files: true,
            subscriptions: true,
            payments: true,
            usageLogs: true,
            sessions: true,
            loginAttempts: true,
          },
        });
        if (!user) {
          return NextResponse.json({ error: "User not found." }, { status: 404 });
        }
        await createAuditLog({
          actorId: actor.id,
          targetUserId: id,
          action: "admin.user.export_gdpr",
          entity: "User",
          entityId: id,
          req,
        });
        return NextResponse.json({ export: user });
      }
      default:
        return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
    }

    await createAuditLog({
      actorId: actor.id,
      targetUserId: id,
      action: `admin.user.${action}`,
      entity: "User",
      entityId: id,
      metadata: result,
      req,
    });

    return NextResponse.json({ success: true, result });
  });
}
