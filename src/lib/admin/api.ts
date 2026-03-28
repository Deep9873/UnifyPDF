import { NextRequest, NextResponse } from "next/server";
import { AdminRole } from "@/lib/db/enums";
import { AdminPermission } from "@/lib/admin/permissions";
import { requireAdmin } from "@/lib/admin/auth";
import { checkAdminRateLimit } from "@/lib/admin/rate-limit";

const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 120;

export async function withAdminAuth(
  req: NextRequest,
  permission: AdminPermission | undefined,
  handler: (actor: { id: string; email: string; role: AdminRole }) => Promise<NextResponse>
): Promise<NextResponse> {
  const method = req.method.toUpperCase();
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    const csrfHeader = req.headers.get("x-csrf-token");
    const csrfCookie = req.cookies.get("csrf_token")?.value;
    if (!csrfHeader || !csrfCookie || csrfHeader !== csrfCookie) {
      return NextResponse.json({ error: "Invalid CSRF token." }, { status: 403 });
    }
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";
  const limiter = checkAdminRateLimit(`admin:${ip}:${req.nextUrl.pathname}`, RATE_MAX, RATE_WINDOW_MS);
  if (!limiter.ok) {
    return NextResponse.json(
      { error: "Rate limit exceeded." },
      {
        status: 429,
        headers: {
          "X-RateLimit-Remaining": String(limiter.remaining),
          "X-RateLimit-Reset": String(Math.floor(limiter.resetAt / 1000)),
        },
      }
    );
  }

  const auth = await requireAdmin(req, permission);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  return handler(auth.actor);
}
