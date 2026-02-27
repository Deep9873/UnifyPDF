import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { withAdminAuth } from "@/lib/admin/api";
import { ADMIN_PERMISSIONS } from "@/lib/admin/permissions";

export async function GET(req: NextRequest) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.analyticsRead, async () => {
    const now = new Date();
    const days = Math.max(7, Math.min(365, Number(req.nextUrl.searchParams.get("days") || 90)));
    const since = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

    const [
      retentionData,
      trafficSource,
      deviceAnalytics,
      countryAnalytics,
      toolPopularity,
      churn,
      revenuePerUser,
      cohortData,
      funnel,
    ] = await Promise.all([
      prisma.$queryRaw<Array<{ week: string; retained: bigint; total: bigint }>>(Prisma.sql`
        SELECT to_char(date_trunc('week',"createdAt"), 'IYYY-IW') AS week,
               COUNT(*) FILTER (WHERE "lastSeenAt" >= NOW() - INTERVAL '7 day')::bigint AS retained,
               COUNT(*)::bigint AS total
        FROM users
        WHERE "createdAt" >= ${since}
        GROUP BY 1
        ORDER BY 1 ASC
      `),
      prisma.$queryRaw<Array<{ source: string; count: bigint }>>(Prisma.sql`
        SELECT COALESCE(source, 'unknown') AS source, COUNT(*)::bigint AS count
        FROM usage_logs
        WHERE "createdAt" >= ${since}
        GROUP BY 1
        ORDER BY count DESC
      `),
      prisma.$queryRaw<Array<{ device: string; count: bigint }>>(Prisma.sql`
        SELECT COALESCE(device, 'unknown') AS device, COUNT(*)::bigint AS count
        FROM usage_logs
        WHERE "createdAt" >= ${since}
        GROUP BY 1
        ORDER BY count DESC
      `),
      prisma.$queryRaw<Array<{ country: string; count: bigint }>>(Prisma.sql`
        SELECT COALESCE(country, 'unknown') AS country, COUNT(*)::bigint AS count
        FROM users
        GROUP BY 1
        ORDER BY count DESC
      `),
      prisma.$queryRaw<Array<{ tool: string; count: bigint }>>(Prisma.sql`
        SELECT tool, COUNT(*)::bigint AS count
        FROM usage_logs
        WHERE "createdAt" >= ${since}
        GROUP BY 1
        ORDER BY count DESC
      `),
      prisma.$queryRaw<Array<{ churn_rate: number }>>(Prisma.sql`
        SELECT
          CASE WHEN COUNT(*) = 0 THEN 0
               ELSE (COUNT(*) FILTER (WHERE status = 'CANCELED')::float / COUNT(*)::float) * 100
          END AS churn_rate
        FROM subscriptions
      `),
      prisma.$queryRaw<Array<{ arpu: number }>>(Prisma.sql`
        SELECT
          CASE WHEN COUNT(DISTINCT u.id) = 0 THEN 0
               ELSE COALESCE(SUM(p."amountCents"),0)::float / COUNT(DISTINCT u.id)::float
          END AS arpu
        FROM users u
        LEFT JOIN payments p ON p."userId" = u.id AND p.status = 'SUCCEEDED'
      `),
      prisma.$queryRaw<Array<{ cohort: string; active_users: bigint }>>(Prisma.sql`
        SELECT to_char(date_trunc('month',"createdAt"), 'YYYY-MM') AS cohort,
               COUNT(*) FILTER (WHERE "lastSeenAt" >= NOW() - INTERVAL '30 day')::bigint AS active_users
        FROM users
        GROUP BY 1
        ORDER BY 1 ASC
      `),
      Promise.all([
        prisma.user.count({ where: { createdAt: { gte: since } } }),
        prisma.usageLog.count({ where: { createdAt: { gte: since } } }),
        prisma.subscription.count({ where: { createdAt: { gte: since } } }),
      ]),
    ]);

    return NextResponse.json({
      retention: retentionData.map((r: { week: string; retained: bigint; total: bigint }) => ({
        week: r.week,
        rate: Number(r.total) === 0 ? 0 : Number(((Number(r.retained) / Number(r.total)) * 100).toFixed(2)),
      })),
      trafficSource: trafficSource.map((r: { source: string; count: bigint }) => ({
        source: r.source,
        count: Number(r.count),
      })),
      deviceAnalytics: deviceAnalytics.map((r: { device: string; count: bigint }) => ({
        device: r.device,
        count: Number(r.count),
      })),
      countryHeatmap: countryAnalytics.map((r: { country: string; count: bigint }) => ({
        country: r.country,
        count: Number(r.count),
      })),
      toolPopularity: toolPopularity.map((r: { tool: string; count: bigint }) => ({
        tool: r.tool,
        count: Number(r.count),
      })),
      churnRate: Number((churn[0]?.churn_rate || 0).toFixed(2)),
      revenuePerUserCents: Number((revenuePerUser[0]?.arpu || 0).toFixed(2)),
      cohorts: cohortData.map((c: { cohort: string; active_users: bigint }) => ({
        cohort: c.cohort,
        activeUsers: Number(c.active_users),
      })),
      conversionFunnel: {
        signups: funnel[0],
        activeToolUsers: funnel[1],
        proUpgrades: funnel[2],
      },
    });
  });
}
