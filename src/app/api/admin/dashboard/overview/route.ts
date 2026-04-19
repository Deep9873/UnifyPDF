import { NextRequest, NextResponse } from "next/server";
import { ProcessingStatus, SubscriptionStatus } from "@/lib/db/enums";
import { prisma } from "@/lib/prisma";
import { withAdminAuth } from "@/lib/admin/api";
import { ADMIN_PERMISSIONS } from "@/lib/admin/permissions";
import {
  getConfiguredExternalApiKeys,
  getProviderMonthlyLimit,
} from "@/lib/server/external-api-usage";
import { getAdobeCredentials, getCloudmersiveApiKeys } from "@/lib/server/provider-config";

type ProviderUsageRow = {
  provider: string;
  keyLabel: string;
  totalCallsMonth: bigint;
  successfulCallsMonth: bigint;
  failedCallsMonth: bigint;
  callsToday: bigint;
  inProgressCalls: bigint;
  lastUsedAt: Date | null;
};

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export async function GET(req: NextRequest) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.dashboardRead, async () => {
    const now = new Date();
    const today = startOfDay(now);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const days = Math.max(7, Math.min(365, Number(req.nextUrl.searchParams.get("days") || 30)));
    const rangeStart = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      activeUsers,
      newUsersToday,
      totalFilesProcessed,
      filesProcessedToday,
      mostUsedTools,
      revenueToday,
      revenueMonth,
      proSubscribers,
      failedProcessingCount,
      totalProcessingCount,
      storageSummary,
      apiUsageToday,
      monthlyUserGrowth,
      dailyRevenue,
      toolDistribution,
      providerUsage,
      recentExternalApiEvents,
      latestExternalApiUsage,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({
        where: {
          OR: [{ lastSeenAt: { gte: new Date(now.getTime() - 15 * 60 * 1000) } }, { updatedAt: { gte: new Date(now.getTime() - 15 * 60 * 1000) } }],
        },
      }),
      prisma.user.count({ where: { createdAt: { gte: today } } }),
      prisma.processedFile.count({ where: { status: ProcessingStatus.COMPLETED } }),
      prisma.processedFile.count({
        where: { status: ProcessingStatus.COMPLETED, createdAt: { gte: today } },
      }),
      prisma.usageLog.groupBy({
        by: ["tool"],
        _count: { _all: true },
        orderBy: { _count: { tool: "desc" } },
        take: 8,
      }),
      prisma.payment.aggregate({
        where: { status: "SUCCEEDED", createdAt: { gte: today } },
        _sum: { amountCents: true },
      }),
      prisma.payment.aggregate({
        where: { status: "SUCCEEDED", createdAt: { gte: monthStart } },
        _sum: { amountCents: true },
      }),
      prisma.subscription.count({ where: { status: SubscriptionStatus.ACTIVE } }),
      prisma.processedFile.count({ where: { status: ProcessingStatus.FAILED } }),
      prisma.processedFile.count(),
      prisma.processedFile.aggregate({
        _sum: { fileSize: true },
        _count: { _all: true },
      }),
      prisma.usageLog.count({ where: { createdAt: { gte: today } } }),
      prisma.$queryRaw<Array<{ month: string; count: bigint }>>`
        SELECT to_char(date_trunc('month',"createdAt"), 'YYYY-MM') AS month, COUNT(*)::bigint AS count
        FROM users
        WHERE "createdAt" >= ${rangeStart}
        GROUP BY 1
        ORDER BY 1 ASC
      `,
      prisma.$queryRaw<Array<{ day: string; revenue: bigint }>>`
        SELECT to_char(date_trunc('day',"createdAt"), 'YYYY-MM-DD') AS day, COALESCE(SUM("amountCents"),0)::bigint AS revenue
        FROM payments
        WHERE "status" = 'SUCCEEDED' AND "createdAt" >= ${rangeStart}
        GROUP BY 1
        ORDER BY 1 ASC
      `,
      prisma.$queryRaw<Array<{ tool: string; count: bigint }>>`
        SELECT "tool" AS tool, COUNT(*)::bigint AS count
        FROM usage_logs
        WHERE "createdAt" >= ${rangeStart}
        GROUP BY 1
        ORDER BY count DESC
        LIMIT 10
      `,
      prisma.$queryRaw<ProviderUsageRow[]>`
        SELECT
          "provider",
          "keyLabel",
          COUNT(*) FILTER (WHERE "createdAt" >= ${monthStart} AND COALESCE("errorCode",'') <> 'started')::bigint AS "totalCallsMonth",
          COUNT(*) FILTER (WHERE "createdAt" >= ${monthStart} AND "success" = true)::bigint AS "successfulCallsMonth",
          COUNT(*) FILTER (WHERE "createdAt" >= ${monthStart} AND "success" = false AND COALESCE("errorCode",'') <> 'started')::bigint AS "failedCallsMonth",
          COUNT(*) FILTER (WHERE "createdAt" >= ${today} AND COALESCE("errorCode",'') <> 'started')::bigint AS "callsToday",
          COUNT(*) FILTER (WHERE COALESCE("errorCode",'') = 'started')::bigint AS "inProgressCalls",
          MAX("createdAt") AS "lastUsedAt"
        FROM "external_api_calls"
        GROUP BY "provider", "keyLabel"
        ORDER BY "provider" ASC, "keyLabel" ASC
      `,
      prisma.externalApiCall.findMany({
        orderBy: { createdAt: "desc" },
        take: 12,
        select: {
          provider: true,
          keyLabel: true,
          operation: true,
          success: true,
          errorCode: true,
          createdAt: true,
        },
      }),
      prisma.$queryRaw<Array<{ latest: Date | null }>>`
        SELECT MAX("createdAt") AS latest
        FROM "external_api_calls"
      `,
    ]);

    const freeUsers = await prisma.user.count({ where: { plan: "FREE" } });
    const conversionRate = totalUsers === 0 ? 0 : (proSubscribers / totalUsers) * 100;
    const errorRate = totalProcessingCount === 0 ? 0 : (failedProcessingCount / totalProcessingCount) * 100;

    const mergedApiKeys = new Map<string, {
      provider: string;
      keyLabel: string;
      totalCallsMonth: number;
      successfulCallsMonth: number;
      failedCallsMonth: number;
      callsToday: number;
      monthlyLimit: number | null;
      remainingThisMonth: number | null;
      lastUsedAt: string | null;
      runtimeVisible: boolean;
      inProgressCalls: number;
    }>();

    for (const item of getConfiguredExternalApiKeys()) {
      mergedApiKeys.set(`${item.provider}:${item.keyLabel}`, {
        provider: item.provider,
        keyLabel: item.keyLabel,
        totalCallsMonth: 0,
        successfulCallsMonth: 0,
        failedCallsMonth: 0,
        callsToday: 0,
        monthlyLimit: item.monthlyLimit,
        remainingThisMonth: item.monthlyLimit,
        lastUsedAt: null,
        runtimeVisible: true,
        inProgressCalls: 0,
      });
    }

    for (const row of providerUsage) {
      const provider = row.provider.toLowerCase();
      const limit = getProviderMonthlyLimit(provider);
      const totalCallsMonth = Number(row.totalCallsMonth);
      const merged = {
        provider,
        keyLabel: row.keyLabel,
        totalCallsMonth,
        successfulCallsMonth: Number(row.successfulCallsMonth),
        failedCallsMonth: Number(row.failedCallsMonth),
        callsToday: Number(row.callsToday),
        monthlyLimit: limit,
        remainingThisMonth: limit === null ? null : Math.max(0, limit - totalCallsMonth),
        lastUsedAt: row.lastUsedAt?.toISOString() || null,
        runtimeVisible: true,
        inProgressCalls: Number(row.inProgressCalls),
      };

      mergedApiKeys.set(`${provider}:${row.keyLabel}`, {
        ...(mergedApiKeys.get(`${provider}:${row.keyLabel}`) || {}),
        ...merged,
      });
    }

    const apiKeys = Array.from(mergedApiKeys.values()).sort((a, b) => {
        if (a.provider !== b.provider) return a.provider.localeCompare(b.provider);
        return a.keyLabel.localeCompare(b.keyLabel);
      });

    return NextResponse.json({
      stats: {
        totalUsers,
        activeUsers,
        newUsersToday,
        totalFilesProcessed,
        filesProcessedToday,
        revenueTodayCents: revenueToday._sum.amountCents || 0,
        revenueMonthCents: revenueMonth._sum.amountCents || 0,
        proSubscribers,
        freeUsers,
        conversionRate: Number(conversionRate.toFixed(2)),
        apiUsageToday,
        failedProcessingCount,
        errorRate: Number(errorRate.toFixed(2)),
        storageUsedBytes: storageSummary._sum.fileSize || 0,
        storageFileCount: storageSummary._count._all || 0,
      },
      mostUsedTools: mostUsedTools.map((item: { tool: string; _count: { _all: number } }) => ({
        tool: item.tool,
        count: item._count._all,
      })),
      charts: {
        monthlyUserGrowth: monthlyUserGrowth.map((row: { month: string; count: bigint }) => ({
          month: row.month,
          users: Number(row.count),
        })),
        dailyRevenue: dailyRevenue.map((row: { day: string; revenue: bigint }) => ({
          day: row.day,
          revenueCents: Number(row.revenue),
        })),
        toolDistribution: toolDistribution.map((row: { tool: string; count: bigint }) => ({
          tool: row.tool,
          count: Number(row.count),
        })),
      },
      providerUsage: {
        monthStart: monthStart.toISOString(),
        keys: apiKeys,
        diagnostics: {
          cloudmersiveEnabled: (process.env.CLOUDMERSIVE_ENABLED || "").trim().toLowerCase() === "true",
          adobeEnabled: (process.env.ADOBE_PDF_SERVICES_ENABLED || "").trim().toLowerCase() === "true",
          cloudmersiveKeysVisible: getCloudmersiveApiKeys().map((item) => item.keyLabel),
          adobeKeysVisible: getAdobeCredentials().map((item) => item.keyLabel),
          latestExternalApiUsageAt: latestExternalApiUsage[0]?.latest?.toISOString() || null,
        },
        recentEvents: recentExternalApiEvents.map((row) => ({
          provider: row.provider,
          keyLabel: row.keyLabel,
          operation: row.operation,
          state:
            row.errorCode === "started"
              ? "started"
              : row.success
              ? "success"
              : "failed",
          errorCode: row.errorCode,
          createdAt: row.createdAt.toISOString(),
        })),
      },
      generatedAt: new Date().toISOString(),
    });
  });
}
