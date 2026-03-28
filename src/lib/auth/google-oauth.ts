import { NextRequest } from "next/server";

const LOCALHOST_HOSTNAMES = new Set(["localhost", "127.0.0.1", "::1"]);

function stripTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

function isLocalhost(hostname: string): boolean {
  return LOCALHOST_HOSTNAMES.has(hostname.trim().toLowerCase());
}

function parseUrlOrNull(value: string): URL | null {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

export function getGoogleAppUrl(req: NextRequest): string {
  const envUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || process.env.APP_URL?.trim() || "";
  const envParsed = parseUrlOrNull(envUrl);
  const requestOrigin = req.nextUrl.origin;
  const requestParsed = parseUrlOrNull(requestOrigin);

  if (envParsed) {
    const envIsInsecureRemote =
      envParsed.protocol === "http:" && !isLocalhost(envParsed.hostname);
    const requestIsSafeLocalhost =
      requestParsed &&
      requestParsed.protocol === "http:" &&
      isLocalhost(requestParsed.hostname);

    if (envIsInsecureRemote && requestIsSafeLocalhost) {
      return stripTrailingSlash(requestOrigin);
    }

    return stripTrailingSlash(envParsed.toString());
  }

  return stripTrailingSlash(requestOrigin);
}

export function getGoogleRedirectUri(req: NextRequest): string {
  const envRedirect = process.env.GOOGLE_REDIRECT_URI?.trim() || "";
  const requestOrigin = req.nextUrl.origin;
  const requestParsed = parseUrlOrNull(requestOrigin);
  const envParsed = parseUrlOrNull(envRedirect);

  if (envParsed) {
    const envIsInsecureRemote =
      envParsed.protocol === "http:" && !isLocalhost(envParsed.hostname);
    const requestIsSafeLocalhost =
      requestParsed &&
      requestParsed.protocol === "http:" &&
      isLocalhost(requestParsed.hostname);

    if (envIsInsecureRemote && requestIsSafeLocalhost) {
      return `${stripTrailingSlash(requestOrigin)}/api/auth/google/callback`;
    }

    return envParsed.toString();
  }

  return `${getGoogleAppUrl(req)}/api/auth/google/callback`;
}

export function getGoogleOAuthConfigError(req: NextRequest): string | null {
  const redirectUri = getGoogleRedirectUri(req);
  const parsed = parseUrlOrNull(redirectUri);
  if (!parsed) return "google_invalid_redirect_uri";

  const isSecure = parsed.protocol === "https:";
  const isAllowedLocalDev = parsed.protocol === "http:" && isLocalhost(parsed.hostname);

  if (!isSecure && !isAllowedLocalDev) {
    return "google_insecure_redirect_uri";
  }

  return null;
}
