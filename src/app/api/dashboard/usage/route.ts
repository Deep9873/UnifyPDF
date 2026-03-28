import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromSession } from "@/lib/auth/session";

type UsageByToolRow = {
  tool: string;
  _count: {
    _all: number;
  };
  _sum: {
    fileSize: number | null;
  };
};

type UsageByDayRow = {
  day: string;
  count: bigint;
};

export async function GET(req: NextRequest) {
  const auth = await getUserFromSession(req);
  if (!auth.ok) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const days = Math.max(7, Math.min(180, Number(req.nextUrl.searchParams.get("days") || 30)));
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const [logs, byTool, byDay] = await Promise.all([
    prisma.usageLog.findMany({
      where: { userId: auth.user.id, createdAt: { gte: since } },
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        id: true,
        tool: true,
        fileSize: true,
        createdAt: true,
        source: true,
      },
    }),
    prisma.usageLog.groupBy({
      by: ["tool"],
      where: { userId: auth.user.id, createdAt: { gte: since } },
      _count: { _all: true },
      _sum: { fileSize: true },
      orderBy: { _count: { tool: "desc" } },
    }),
    prisma.$queryRaw<Array<{ day: string; count: bigint }>>`
      SELECT to_char(date_trunc('day',"createdAt"), 'YYYY-MM-DD') AS day, COUNT(*)::bigint AS count
      FROM usage_logs
      WHERE "userId" = ${auth.user.id} AND "createdAt" >= ${since}
      GROUP BY 1
      ORDER BY 1 ASC
    `,
  ]);

  return NextResponse.json({
    logs,
    byTool: byTool.map((row: UsageByToolRow) => ({
      tool: row.tool,
      count: row._count._all,
      totalBytes: row._sum.fileSize || 0,
    })),
    byDay: byDay.map((row: UsageByDayRow) => ({
      day: row.day,
      count: Number(row.count),
    })),
  });
}
