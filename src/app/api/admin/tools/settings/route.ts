import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAdminAuth } from "@/lib/admin/api";
import { ADMIN_PERMISSIONS } from "@/lib/admin/permissions";
import { createAuditLog } from "@/lib/admin/audit";
import { PDF_TOOLS, FREE_PLAN_LIMITS } from "@/lib/constants";

export async function GET(req: NextRequest) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.toolsRead, async () => {
    let toolSettings = await prisma.toolSetting.findMany({ orderBy: { toolKey: "asc" } });
    if (toolSettings.length === 0) {
      await prisma.toolSetting.createMany({
        data: PDF_TOOLS.map((tool) => ({
          toolKey: tool.id,
          enabled: true,
          isBeta: false,
          maxFileSizeMb: Math.floor(FREE_PLAN_LIMITS.maxFileSize / (1024 * 1024)),
          freeDailyLimit: FREE_PLAN_LIMITS.dailyUses,
          queuePriority: 100,
        })),
      });
      toolSettings = await prisma.toolSetting.findMany({ orderBy: { toolKey: "asc" } });
    }
    const rateLimits = await prisma.rateLimitPolicy.findMany({ orderBy: { tier: "asc" } });
    return NextResponse.json({ toolSettings, rateLimits });
  });
}

export async function PUT(req: NextRequest) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.toolsWrite, async (actor) => {
    const body = await req.json().catch(() => null);
    if (!Array.isArray(body?.tools)) {
      return NextResponse.json({ error: "tools array is required." }, { status: 400 });
    }

    await prisma.$transaction(
      body.tools.map(
        (tool: {
          toolKey: string;
          enabled?: boolean;
          isBeta?: boolean;
          maxFileSizeMb?: number;
          freeDailyLimit?: number;
          compressionPreset?: string | null;
          watermarkDefault?: string | null;
          seoDescription?: string | null;
          queuePriority?: number;
        }) =>
          prisma.toolSetting.upsert({
            where: { toolKey: tool.toolKey },
            create: {
              toolKey: tool.toolKey,
              enabled: tool.enabled ?? true,
              isBeta: tool.isBeta ?? false,
              maxFileSizeMb: tool.maxFileSizeMb ?? 50,
              freeDailyLimit: tool.freeDailyLimit ?? 10,
              compressionPreset: tool.compressionPreset ?? null,
              watermarkDefault: tool.watermarkDefault ?? null,
              seoDescription: tool.seoDescription ?? null,
              queuePriority: tool.queuePriority ?? 100,
            },
            update: {
              enabled: tool.enabled,
              isBeta: tool.isBeta,
              maxFileSizeMb: tool.maxFileSizeMb,
              freeDailyLimit: tool.freeDailyLimit,
              compressionPreset: tool.compressionPreset,
              watermarkDefault: tool.watermarkDefault,
              seoDescription: tool.seoDescription,
              queuePriority: tool.queuePriority,
            },
          })
      )
    );

    await createAuditLog({
      actorId: actor.id,
      action: "admin.tool_settings.bulk_update",
      entity: "ToolSetting",
      metadata: { count: body.tools.length },
      req,
    });

    return NextResponse.json({ success: true });
  });
}
