import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromSession } from "@/lib/auth/session";
import { getPlanMaxUploadMb } from "@/lib/server/upload-limits";
import { FREE_PLAN_LIMITS } from "@/lib/constants";

export async function GET(req: NextRequest) {
  const toolKey = req.nextUrl.searchParams.get("toolKey") || "";
  if (!toolKey) {
    return NextResponse.json({ error: "toolKey is required." }, { status: 400 });
  }

  try {
    const auth = await getUserFromSession(req);
    const maxFileSizeMb = getPlanMaxUploadMb(auth.ok ? auth.user.plan : "FREE");

    const setting = await prisma.toolSetting.findUnique({
      where: { toolKey },
    });

    if (!setting) {
      return NextResponse.json({
        toolKey,
        enabled: true,
        maxFileSizeMb,
        freeDailyLimit: FREE_PLAN_LIMITS.dailyUses,
        queuePriority: 100,
        isBeta: false,
      });
    }

    return NextResponse.json({
      ...setting,
      maxFileSizeMb,
    });
  } catch (error) {
    console.error("Tool settings fallback (DB unavailable):", error);
    const auth = await getUserFromSession(req).catch(() => ({ ok: false } as const));
    const maxFileSizeMb = getPlanMaxUploadMb(auth.ok ? auth.user.plan : "FREE");
    return NextResponse.json({
      toolKey,
      enabled: true,
      maxFileSizeMb,
      freeDailyLimit: FREE_PLAN_LIMITS.dailyUses,
      queuePriority: 100,
      isBeta: false,
    });
  }
}
