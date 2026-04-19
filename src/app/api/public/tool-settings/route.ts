import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromSession } from "@/lib/auth/session";
import { getPlanMaxUploadMb } from "@/lib/server/upload-limits";
import { resolveToolAccessPlan } from "@/lib/subscription/tool-access";
import { FREE_PLAN_LIMITS } from "@/lib/constants";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const noStoreHeaders = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
};

export async function GET(req: NextRequest) {
  const toolKey = req.nextUrl.searchParams.get("toolKey") || "";
  if (!toolKey) {
    return NextResponse.json({ error: "toolKey is required." }, { status: 400 });
  }

  try {
    const auth = await getUserFromSession(req);
    const accessPlan = resolveToolAccessPlan({
      isAuthenticated: auth.ok,
      storedPlan: auth.ok ? auth.user.plan : "FREE",
    });
    const maxFileSizeMb = getPlanMaxUploadMb(accessPlan, auth.ok);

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
      }, { headers: noStoreHeaders });
    }

    return NextResponse.json({
      ...setting,
      maxFileSizeMb,
    }, { headers: noStoreHeaders });
  } catch (error) {
    console.error("Tool settings fallback (DB unavailable):", error);
    const auth = await getUserFromSession(req).catch(() => ({ ok: false } as const));
    const accessPlan = resolveToolAccessPlan({
      isAuthenticated: auth.ok,
      storedPlan: auth.ok ? auth.user.plan : "FREE",
    });
    const maxFileSizeMb = getPlanMaxUploadMb(accessPlan, auth.ok);
    return NextResponse.json({
      toolKey,
      enabled: true,
      maxFileSizeMb,
      freeDailyLimit: FREE_PLAN_LIMITS.dailyUses,
      queuePriority: 100,
      isBeta: false,
    }, { headers: noStoreHeaders });
  }
}
