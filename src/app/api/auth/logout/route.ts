import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { buildExpiredSessionCookieOptions } from "@/lib/auth/cookies";

// POST /api/auth/logout
export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get("token")?.value;
    if (token) {
      await prisma.session.updateMany({
        where: { token },
        data: { revokedAt: new Date() },
      });
    }

    const res = NextResponse.json({ success: true });
    res.cookies.set("token", "", buildExpiredSessionCookieOptions(req));
    return res;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Logout failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
