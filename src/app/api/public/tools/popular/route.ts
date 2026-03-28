import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type PopularToolRow = {
  tool: string;
  _count: {
    _all: number;
  };
};

export async function GET() {
  try {
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const rows = await prisma.usageLog.groupBy({
      by: ["tool"],
      where: { createdAt: { gte: since } },
      _count: { _all: true },
      orderBy: { _count: { tool: "desc" } },
      take: 50,
    });

    return NextResponse.json({
      tools: rows.map((row: PopularToolRow) => ({
        tool: row.tool,
        count: row._count._all,
      })),
    });
  } catch (error) {
    console.error("Failed to load popular tools:", error);
    return NextResponse.json({ tools: [] });
  }
}
