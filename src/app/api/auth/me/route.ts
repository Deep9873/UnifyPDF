import { NextRequest, NextResponse } from "next/server";
import { getUserFromSession } from "@/lib/auth/session";
import { computeDaysLeft } from "@/lib/subscription/pro-expiry";

export async function GET(req: NextRequest) {
  const auth = await getUserFromSession(req);
  if (!auth.ok) {
    return NextResponse.json({ user: null }, { status: 200 });
  }

  const subscriptionDaysLeft = computeDaysLeft(auth.user.proExpiresAt);

  return NextResponse.json({
    user: {
      id: auth.user.id,
      email: auth.user.email,
      name: auth.user.name,
      plan: auth.user.plan,
      proExpiresAt: auth.user.proExpiresAt,
      subscriptionDaysLeft,
      adminRole: auth.user.adminRole,
      dailyUses: auth.user.dailyUses,
      status: auth.user.status,
    },
  });
}
