import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromSession } from "@/lib/auth/session";
import { computeDaysLeft } from "@/lib/subscription/pro-expiry";

type ToolCountRow = {
  toolUsed: string;
  _count: {
    _all: number;
  };
};

type UsageByDayRow = {
  day: string;
  count: bigint;
};

type UsageByToolRow = {
  tool: string;
  count: bigint;
};

function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export async function GET(req: NextRequest) {
  try {
    const auth = await getUserFromSession(req);
    if (!auth.ok) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const today = startOfToday();
    let dailyUses = auth.user.dailyUses;
    let dailyResetAt = auth.user.dailyResetAt;

    if (dailyResetAt < today) {
      const updated = await prisma.user.update({
        where: { id: auth.user.id },
        data: { dailyUses: 0, dailyResetAt: today },
        select: { dailyUses: true, dailyResetAt: true },
      });
      dailyUses = updated.dailyUses;
      dailyResetAt = updated.dailyResetAt;
    }

    const dailyLimit = null;
    const dailyLeft = null;

    const since30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const since7 = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [filesProcessed, totalBytes, recentFiles, toolCounts, usageByDay, usageByTool] =
      await Promise.all([
        prisma.processedFile.count({
          where: { userId: auth.user.id, status: "COMPLETED" },
        }),
        prisma.processedFile.aggregate({
          where: { userId: auth.user.id, status: "COMPLETED" },
          _sum: { fileSize: true },
        }),
        prisma.processedFile.findMany({
          where: { userId: auth.user.id },
          orderBy: { createdAt: "desc" },
          take: 12,
          select: {
            id: true,
            toolUsed: true,
            originalName: true,
            fileSize: true,
            status: true,
            createdAt: true,
          },
        }),
        prisma.processedFile.groupBy({
          by: ["toolUsed"],
          where: { userId: auth.user.id, createdAt: { gte: since30 } },
          _count: { _all: true },
          orderBy: { _count: { toolUsed: "desc" } },
          take: 6,
        }),
        prisma.$queryRaw<Array<{ day: string; count: bigint }>>`
          SELECT to_char(date_trunc('day',"createdAt"), 'YYYY-MM-DD') AS day, COUNT(*)::bigint AS count
          FROM usage_logs
          WHERE "userId" = ${auth.user.id} AND "createdAt" >= ${since7}
          GROUP BY 1
          ORDER BY 1 ASC
        `,
        prisma.$queryRaw<Array<{ tool: string; count: bigint }>>`
          SELECT "tool" AS tool, COUNT(*)::bigint AS count
          FROM usage_logs
          WHERE "userId" = ${auth.user.id} AND "createdAt" >= ${since30}
          GROUP BY 1
          ORDER BY count DESC
          LIMIT 10
        `,
      ]);

    return NextResponse.json({
      user: {
        id: auth.user.id,
        email: auth.user.email,
        name: auth.user.name,
        plan: auth.user.plan,
        proExpiresAt: auth.user.proExpiresAt,
        subscriptionDaysLeft: computeDaysLeft(auth.user.proExpiresAt),
        dailyUses,
        dailyResetAt,
        dailyLimit,
        dailyLeft,
        lastLoginAt: auth.user.lastLoginAt,
      },
      stats: {
        filesProcessed,
        totalStorageBytes: totalBytes._sum.fileSize || 0,
        toolsUsedCount: toolCounts.length,
      },
      recentFiles,
      topTools: toolCounts.map((row: ToolCountRow) => ({
        tool: row.toolUsed,
        count: row._count._all,
      })),
      usageByDay: usageByDay.map((row: UsageByDayRow) => ({
        day: row.day,
        count: Number(row.count),
      })),
      usageByTool: usageByTool.map((row: UsageByToolRow) => ({
        tool: row.tool,
        count: Number(row.count),
      })),
    });
  } catch (error) {
    console.error("Dashboard overview error:", error);
    return NextResponse.json({ error: "Failed to load dashboard overview." }, { status: 500 });
  }
}
