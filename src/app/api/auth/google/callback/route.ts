import { NextRequest, NextResponse } from "next/server";
import {
  AdminRole,
  AuthProvider,
  Plan,
  UserStatus,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { signJwt } from "@/lib/auth/jwt";

const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_TOKENINFO_URL = "https://oauth2.googleapis.com/tokeninfo";
const OAUTH_STATE_COOKIE = "google_oauth_state";

type GoogleTokenInfo = {
  email?: string;
  email_verified?: string;
  name?: string;
  picture?: string;
  aud?: string;
  iss?: string;
  exp?: string;
};

function getAppUrl(req: NextRequest): string {
  const fromEnv =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || process.env.APP_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/+$/, "");
  return req.nextUrl.origin;
}

function getRedirectUri(req: NextRequest): string {
  const fromEnv = process.env.GOOGLE_REDIRECT_URI?.trim();
  if (fromEnv) return fromEnv;
  return `${getAppUrl(req)}/api/auth/google/callback`;
}

function authRedirect(req: NextRequest, error: string) {
  const url = new URL("/auth/login", getAppUrl(req));
  url.searchParams.set("error", error);
  const res = NextResponse.redirect(url);
  const isHttps =
    req.nextUrl.protocol === "https:" ||
    req.headers.get("x-forwarded-proto") === "https";
  res.cookies.set(OAUTH_STATE_COOKIE, "", {
    httpOnly: true,
    secure: isHttps,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const oauthError = req.nextUrl.searchParams.get("error");

  if (oauthError) {
    return authRedirect(req, "google_access_denied");
  }

  if (!code || !state) {
    return authRedirect(req, "google_invalid_callback");
  }

  const storedState = req.cookies.get(OAUTH_STATE_COOKIE)?.value;
  if (!storedState || storedState !== state) {
    return authRedirect(req, "google_state_mismatch");
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return authRedirect(req, "google_not_configured");
  }

  try {
    const tokenResponse = await fetch(GOOGLE_TOKEN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: getRedirectUri(req),
        grant_type: "authorization_code",
      }),
      cache: "no-store",
    });

    const tokenJson = (await tokenResponse.json().catch(() => null)) as
      | {
          access_token?: string;
          id_token?: string;
          error?: string;
        }
      | null;

    if (!tokenResponse.ok || !tokenJson?.id_token) {
      return authRedirect(req, "google_token_exchange_failed");
    }

    const tokenInfoResponse = await fetch(
      `${GOOGLE_TOKENINFO_URL}?id_token=${encodeURIComponent(tokenJson.id_token)}`,
      { cache: "no-store" }
    );
    const tokenInfo = (await tokenInfoResponse.json().catch(() => null)) as GoogleTokenInfo | null;

    if (!tokenInfoResponse.ok || !tokenInfo?.email) {
      return authRedirect(req, "google_profile_fetch_failed");
    }

    const iss = String(tokenInfo.iss || "");
    const isValidIssuer =
      iss === "https://accounts.google.com" || iss === "accounts.google.com";
    const audienceMatches = String(tokenInfo.aud || "") === clientId;
    const exp = Number(tokenInfo.exp || 0);
    const notExpired = Number.isFinite(exp) && exp * 1000 > Date.now();
    const emailVerified = String(tokenInfo.email_verified || "") === "true";

    if (!isValidIssuer || !audienceMatches || !notExpired || !emailVerified) {
      return authRedirect(req, "google_token_invalid");
    }

    const normalizedEmail = String(tokenInfo.email).toLowerCase().trim();
    const name = String(tokenInfo.name || "").trim();
    const avatar = String(tokenInfo.picture || "").trim() || null;

    let user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email: normalizedEmail,
          name: name || normalizedEmail.split("@")[0],
          avatar,
          provider: AuthProvider.GOOGLE,
          plan: Plan.FREE,
          status: UserStatus.ACTIVE,
          adminRole: AdminRole.NONE,
        },
      });
    } else {
      if (user.status !== UserStatus.ACTIVE) {
        return authRedirect(req, "account_inactive");
      }

      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          name: user.name || name || user.name,
          avatar: avatar || user.avatar,
          provider:
            user.provider === AuthProvider.EMAIL && user.password
              ? user.provider
              : AuthProvider.GOOGLE,
          lastSeenAt: new Date(),
        },
      });
    }

    const token = signJwt({
      userId: user.id,
      email: user.email,
      role: String(user.adminRole),
      plan: user.plan,
    });

    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: {
          lastLoginAt: new Date(),
          lastSeenAt: new Date(),
        },
      }),
      prisma.session.create({
        data: {
          userId: user.id,
          token,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          ipAddress:
            req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
            req.headers.get("x-real-ip"),
          userAgent: req.headers.get("user-agent"),
        },
      }),
      prisma.loginAttempt.create({
        data: {
          userId: user.id,
          email: normalizedEmail,
          ipAddress:
            req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
            req.headers.get("x-real-ip"),
          userAgent: req.headers.get("user-agent"),
          success: true,
          reason: "google_oauth",
        },
      }),
    ]);

    const redirectPath = String(user.adminRole).includes("ADMIN")
      ? "/admin"
      : "/dashboard";
    const redirectUrl = new URL(redirectPath, getAppUrl(req));

    const res = NextResponse.redirect(redirectUrl);
    const isHttps =
      req.nextUrl.protocol === "https:" ||
      req.headers.get("x-forwarded-proto") === "https";

    res.cookies.set("token", token, {
      httpOnly: true,
      secure: isHttps,
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });
    res.cookies.set(OAUTH_STATE_COOKIE, "", {
      httpOnly: true,
      secure: isHttps,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });

    return res;
  } catch (error) {
    console.error("Google OAuth callback error:", error);
    return authRedirect(req, "google_auth_failed");
  }
}
