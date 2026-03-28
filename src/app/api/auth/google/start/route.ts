import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { buildSessionCookieOptions } from "@/lib/auth/cookies";
import {
  getGoogleAppUrl,
  getGoogleOAuthConfigError,
  getGoogleRedirectUri,
} from "@/lib/auth/google-oauth";

const GOOGLE_AUTH_BASE = "https://accounts.google.com/o/oauth2/v2/auth";
const OAUTH_STATE_COOKIE = "google_oauth_state";

export async function GET(req: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!clientId) {
    return NextResponse.json(
      { error: "Google OAuth is not configured (missing GOOGLE_CLIENT_ID)." },
      { status: 500 }
    );
  }

  const configError = getGoogleOAuthConfigError(req);
  if (configError) {
    const redirectUrl = new URL("/auth/login", getGoogleAppUrl(req));
    redirectUrl.searchParams.set("error", configError);
    return NextResponse.redirect(redirectUrl);
  }

  const state = randomBytes(24).toString("hex");
  const redirectUri = getGoogleRedirectUri(req);
  const url = new URL(GOOGLE_AUTH_BASE);
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", state);
  url.searchParams.set("prompt", "select_account");
  url.searchParams.set("access_type", "online");
  url.searchParams.set("include_granted_scopes", "true");

  const res = NextResponse.redirect(url.toString());
  res.cookies.set(OAUTH_STATE_COOKIE, state, buildSessionCookieOptions(req, 60 * 10));

  return res;
}
