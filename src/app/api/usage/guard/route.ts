import { NextRequest, NextResponse } from "next/server";
import { getUserFromSession } from "@/lib/auth/session";
import {
  attachAnonymousDeviceCookie,
  getAnonymousUsageStatus,
} from "@/lib/usage/anonymous-limit";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const auth = await getUserFromSession(req);
    if (auth.ok) {
      return NextResponse.json({
        allowed: true,
        requiresAuth: false,
        unlimited: true,
        plan: auth.user.plan,
        remaining: null,
        limit: null,
      });
    }

    const status = await getAnonymousUsageStatus(req);
    if (!status.config.enabled) {
      const res = NextResponse.json({
        allowed: true,
        requiresAuth: false,
        unlimited: false,
        remaining: null,
        limit: null,
        used: 0,
      });
      attachAnonymousDeviceCookie(req, res);
      return res;
    }

    if (!status.allowed) {
      const res = NextResponse.json(
        {
          allowed: false,
          requiresAuth: true,
          code: "ANON_DAILY_LIMIT_REACHED",
          limit: status.config.dailyLimit,
          used: status.used,
          remaining: 0,
          message:
            "Daily anonymous limit reached. Please log in to continue with unlimited operations.",
        },
        { status: 429 }
      );
      attachAnonymousDeviceCookie(req, res);
      return res;
    }

    const res = NextResponse.json({
      allowed: true,
      requiresAuth: false,
      unlimited: false,
      limit: status.config.dailyLimit,
      used: status.used,
      remaining: status.remaining,
    });
    attachAnonymousDeviceCookie(req, res);
    return res;
  } catch (error) {
    console.error("Usage guard fallback (DB unavailable):", error);
    const res = NextResponse.json({
      allowed: true,
      requiresAuth: false,
      unlimited: false,
      limit: null,
      used: 0,
      remaining: null,
    });
    attachAnonymousDeviceCookie(req, res);
    return res;
  }
}
