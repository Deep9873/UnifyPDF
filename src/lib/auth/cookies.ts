import { NextRequest } from "next/server";

type SameSite = "lax" | "strict" | "none";

function isSecureRequest(req: NextRequest): boolean {
  return (
    req.nextUrl.protocol === "https:" ||
    req.headers.get("x-forwarded-proto") === "https"
  );
}

function getCookieDomain(): string | undefined {
  const value = process.env.COOKIE_DOMAIN?.trim();
  return value || undefined;
}

function getCookieSameSite(): SameSite {
  const value = process.env.COOKIE_SAME_SITE?.trim().toLowerCase();
  if (value === "strict" || value === "none") return value;
  return "lax";
}

export function buildSessionCookieOptions(
  req: NextRequest,
  maxAge: number
): {
  httpOnly: true;
  secure: boolean;
  sameSite: SameSite;
  path: "/";
  maxAge: number;
  domain?: string;
} {
  return {
    httpOnly: true,
    secure: isSecureRequest(req),
    sameSite: getCookieSameSite(),
    path: "/",
    maxAge,
    domain: getCookieDomain(),
  };
}

export function buildExpiredSessionCookieOptions(
  req: NextRequest
): {
  httpOnly: true;
  secure: boolean;
  sameSite: SameSite;
  path: "/";
  maxAge: 0;
  domain?: string;
} {
  return {
    httpOnly: true,
    secure: isSecureRequest(req),
    sameSite: getCookieSameSite(),
    path: "/",
    maxAge: 0,
    domain: getCookieDomain(),
  };
}
