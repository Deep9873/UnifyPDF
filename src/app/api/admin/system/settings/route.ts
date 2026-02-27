import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAdminAuth } from "@/lib/admin/api";
import { ADMIN_PERMISSIONS } from "@/lib/admin/permissions";
import { createAuditLog } from "@/lib/admin/audit";
import { createHash, randomBytes } from "node:crypto";
import { ANON_USAGE_LIMIT_SETTING_KEY } from "@/lib/usage/anonymous-limit";
import { getProcessingQueueSnapshot } from "@/lib/security/processing-queue";

export async function GET(req: NextRequest) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.systemWrite, async () => {
    const [systemSettings, featureFlags, scheduledTasks, latestMetrics] = await Promise.all([
      prisma.systemSetting.findMany({ orderBy: { key: "asc" } }),
      prisma.featureFlag.findMany({ orderBy: { key: "asc" } }),
      prisma.scheduledTask.findMany({ orderBy: { name: "asc" } }),
      prisma.systemMetric.findMany({
        orderBy: { collectedAt: "desc" },
        take: 100,
      }),
    ]);

    return NextResponse.json({
      systemSettings,
      featureFlags,
      scheduledTasks,
      latestMetrics,
      queue: getProcessingQueueSnapshot(),
    });
  });
}

export async function PUT(req: NextRequest) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.systemWrite, async (actor) => {
    const body = await req.json().catch(() => null);
    const action = String(body?.action || "");

    if (action === "maintenance_mode") {
      const row = await prisma.systemSetting.upsert({
        where: { key: "maintenance_mode" },
        create: {
          key: "maintenance_mode",
          value: {
            enabled: Boolean(body?.enabled),
            message: String(body?.message || "Scheduled maintenance in progress."),
          },
        },
        update: {
          value: {
            enabled: Boolean(body?.enabled),
            message: String(body?.message || "Scheduled maintenance in progress."),
          },
        },
      });
      await createAuditLog({
        actorId: actor.id,
        action: "admin.system.maintenance_mode",
        entity: "SystemSetting",
        entityId: row.id,
        metadata: row.value as Record<string, unknown>,
        req,
      });
      return NextResponse.json({ setting: row });
    }

    if (action === "anonymous_usage_limit") {
      const dailyLimitRaw = Number(body?.dailyLimit ?? 10);
      const dailyLimit = Number.isFinite(dailyLimitRaw)
        ? Math.max(1, Math.min(1000, Math.floor(dailyLimitRaw)))
        : 10;

      const row = await prisma.systemSetting.upsert({
        where: { key: ANON_USAGE_LIMIT_SETTING_KEY },
        create: {
          key: ANON_USAGE_LIMIT_SETTING_KEY,
          value: {
            enabled: body?.enabled !== false,
            dailyLimit,
          },
        },
        update: {
          value: {
            enabled: body?.enabled !== false,
            dailyLimit,
          },
        },
      });

      await createAuditLog({
        actorId: actor.id,
        action: "admin.system.anonymous_usage_limit",
        entity: "SystemSetting",
        entityId: row.id,
        metadata: row.value as Record<string, unknown>,
        req,
      });

      return NextResponse.json({ setting: row });
    }

    if (action === "feature_flag") {
      const flag = await prisma.featureFlag.upsert({
        where: { key: body.key },
        create: {
          key: body.key,
          enabled: Boolean(body.enabled),
          description: body.description || null,
          rollout: Number(body.rollout ?? 100),
        },
        update: {
          enabled: Boolean(body.enabled),
          description: body.description || null,
          rollout: Number(body.rollout ?? 100),
        },
      });
      await createAuditLog({
        actorId: actor.id,
        action: "admin.system.feature_flag",
        entity: "FeatureFlag",
        entityId: flag.id,
        metadata: { key: flag.key, enabled: flag.enabled, rollout: flag.rollout },
        req,
      });
      return NextResponse.json({ flag });
    }

    if (action === "pricing_plan") {
      const plan = await prisma.pricingPlan.upsert({
        where: { plan: body.plan },
        create: {
          plan: body.plan,
          amountCents: Number(body.amountCents || 0),
          currency: body.currency || "usd",
          interval: body.interval || "month",
          active: body.active ?? true,
        },
        update: {
          amountCents: Number(body.amountCents || 0),
          currency: body.currency || "usd",
          interval: body.interval || "month",
          active: body.active ?? true,
        },
      });
      await createAuditLog({
        actorId: actor.id,
        action: "admin.system.pricing_plan",
        entity: "PricingPlan",
        entityId: plan.id,
        metadata: { plan: plan.plan, amountCents: plan.amountCents },
        req,
      });
      return NextResponse.json({ plan });
    }

    if (action === "scheduled_task") {
      const task = await prisma.scheduledTask.upsert({
        where: { name: body.name },
        create: {
          name: body.name,
          cron: body.cron,
          status: body.status || "ACTIVE",
          metadata: body.metadata || {},
        },
        update: {
          cron: body.cron,
          status: body.status || "ACTIVE",
          metadata: body.metadata || {},
        },
      });
      await createAuditLog({
        actorId: actor.id,
        action: "admin.system.scheduled_task",
        entity: "ScheduledTask",
        entityId: task.id,
        metadata: { name: task.name, status: task.status },
        req,
      });
      return NextResponse.json({ task });
    }

    if (action === "create_api_key") {
      const raw = `uk_${randomBytes(24).toString("hex")}`;
      const keyHash = createHash("sha256").update(raw).digest("hex");
      const apiKey = await prisma.apiKey.create({
        data: {
          userId: actor.id,
          name: body.name || "Admin API Key",
          keyHash,
        },
      });
      await createAuditLog({
        actorId: actor.id,
        action: "admin.system.create_api_key",
        entity: "ApiKey",
        entityId: apiKey.id,
        req,
      });
      return NextResponse.json({
        apiKey: raw,
        metadata: { id: apiKey.id, name: apiKey.name, createdAt: apiKey.createdAt },
      });
    }

    if (action === "revoke_api_key") {
      const apiKey = await prisma.apiKey.update({
        where: { id: body.id },
        data: { revokedAt: new Date() },
      });
      await createAuditLog({
        actorId: actor.id,
        action: "admin.system.revoke_api_key",
        entity: "ApiKey",
        entityId: apiKey.id,
        req,
      });
      return NextResponse.json({ apiKey });
    }

    if (action === "trigger_backup") {
      // Hook this to your infra job runner (e.g., ECS task, Temporal, BullMQ worker).
      const task = await prisma.scheduledTask.upsert({
        where: { name: "database_backup" },
        create: {
          name: "database_backup",
          cron: "on-demand",
          status: "ACTIVE",
          metadata: { triggeredBy: actor.id, triggeredAt: new Date().toISOString() },
        },
        update: {
          metadata: { triggeredBy: actor.id, triggeredAt: new Date().toISOString() },
          lastRunAt: new Date(),
        },
      });
      await createAuditLog({
        actorId: actor.id,
        action: "admin.system.trigger_backup",
        entity: "ScheduledTask",
        entityId: task.id,
        req,
      });
      return NextResponse.json({ success: true, task });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  });
}
