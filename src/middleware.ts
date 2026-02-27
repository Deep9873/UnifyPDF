import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

type RateLimitEntry = { count: number; resetAt: number };
type PlanTier = "ANON" | "FREE" | "PRO";

const EDGE_RATE_LIMIT_STORE_KEY = "__unifypdf_edge_rate_limit_store__";

function getRateLimitStore(): Map<string, RateLimitEntry> {
  const globalWithStore = globalThis as typeof globalThis & {
    [EDGE_RATE_LIMIT_STORE_KEY]?: Map<string, RateLimitEntry>;
  };
  if (!globalWithStore[EDGE_RATE_LIMIT_STORE_KEY]) {
    globalWithStore[EDGE_RATE_LIMIT_STORE_KEY] = new Map<string, RateLimitEntry>();
  }
  return globalWithStore[EDGE_RATE_LIMIT_STORE_KEY]!;
}

function readClientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

function hitRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; remaining: number; resetAt: number; retryAfterSec: number } {
  const now = Date.now();
  const store = getRateLimitStore();
  const existing = store.get(key);

  // Opportunistic cleanup to keep memory bounded.
  if (store.size > 10_000 && Math.random() < 0.02) {
    for (const [entryKey, entry] of store.entries()) {
      if (entry.resetAt <= now) {
        store.delete(entryKey);
      }
    }
  }

  if (!existing || now > existing.resetAt) {
    const resetAt = now + windowMs;
    store.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      resetAt,
      retryAfterSec: Math.ceil(windowMs / 1000),
    };
  }

  existing.count += 1;
  const remaining = Math.max(0, limit - existing.count);
  const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
  return {
    allowed: existing.count <= limit,
    remaining,
    resetAt: existing.resetAt,
    retryAfterSec,
  };
}

function readPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = JSON.parse(atob(payload));
    return json;
  } catch {
    return null;
  }
}

function hasAdminRole(payload: Record<string, unknown> | null): boolean {
  const role = String(payload?.role ?? payload?.adminRole ?? "");
  return role.includes("ADMIN");
}

function getPlanTier(payload: Record<string, unknown> | null): PlanTier {
  if (!payload) return "ANON";
  const plan = String(payload.plan || "").toUpperCase();
  return plan === "PRO" ? "PRO" : "FREE";
}

function isExpired(payload: Record<string, unknown> | null): boolean {
  const exp = Number(payload?.exp || 0);
  if (!exp) return false;
  return Date.now() >= exp * 1000;
}

export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const token = request.cookies.get("token")?.value;
  const payload = token ? readPayload(token) : null;
  const clientIp = readClientIp(request);

  const isDashboardPage = path.startsWith("/dashboard");
  const isAdminPage = path.startsWith("/admin");
  const isAdminApi = path.startsWith("/api/admin");
  const isLoginApi = path === "/api/auth/login";
  const isRegisterApi = path === "/api/auth/register";
  const isProcessApi = path === "/api/process";
  const isToolOrConvertApi = path.startsWith("/api/tools/") || path.startsWith("/api/convert/");

  if (isLoginApi || isRegisterApi) {
    const limit = isLoginApi ? 45 : 20;
    const rate = hitRateLimit(`auth:${path}:${clientIp}`, limit, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later.", code: "AUTH_RATE_LIMITED" },
        {
          status: 429,
          headers: {
            "Retry-After": String(rate.retryAfterSec),
            "X-RateLimit-Limit": String(limit),
            "X-RateLimit-Remaining": String(rate.remaining),
            "X-RateLimit-Reset": String(Math.floor(rate.resetAt / 1000)),
          },
        }
      );
    }
  }

  if (isProcessApi || isToolOrConvertApi) {
    const tier = getPlanTier(payload);
    const limit = tier === "PRO" ? 240 : tier === "FREE" ? 120 : 60;
    const subject =
      typeof payload?.userId === "string" && payload.userId
        ? `user:${payload.userId}`
        : `ip:${clientIp}`;
    const routeBucket = isProcessApi ? "process" : "tools";
    const rate = hitRateLimit(`processing:${routeBucket}:${subject}`, limit, 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: "Too many processing requests. Please wait and try again.",
          code: "PROCESSING_RATE_LIMITED",
          tier,
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(rate.retryAfterSec),
            "X-RateLimit-Limit": String(limit),
            "X-RateLimit-Remaining": String(rate.remaining),
            "X-RateLimit-Reset": String(Math.floor(rate.resetAt / 1000)),
          },
        }
      );
    }
  }

  if (!token && (isDashboardPage || isAdminPage || isAdminApi)) {
    if (isAdminApi) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/auth/login", request.url));
  }

  if (token && (isAdminPage || isAdminApi)) {
    if (!payload || isExpired(payload) || !hasAdminRole(payload)) {
      if (isAdminApi) {
        return NextResponse.json({ error: "Admin access required." }, { status: 403 });
      }
      return NextResponse.redirect(new URL("/auth/login", request.url));
    }
  }

  const response = NextResponse.next();
  const isHttps =
    request.nextUrl.protocol === "https:" ||
    request.headers.get("x-forwarded-proto") === "https";
  if ((isAdminPage || isAdminApi) && !request.cookies.get("csrf_token")?.value) {
    response.cookies.set("csrf_token", crypto.randomUUID(), {
      httpOnly: false,
      secure: isHttps,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    });
  }
  return response;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/admin/:path*",
    "/api/admin/:path*",
    "/api/process/:path*",
    "/api/tools/:path*",
    "/api/convert/:path*",
    "/api/auth/login",
    "/api/auth/register",
  ],
};
