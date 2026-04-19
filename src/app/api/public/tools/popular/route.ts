import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getEnabledPublicToolIds } from "@/lib/public-tool-catalog";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const noStoreHeaders = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
};

type PopularToolRow = {
  tool: string;
  _count: {
    _all: number;
  };
};

export async function GET() {
  try {
    const enabledToolIds = new Set(await getEnabledPublicToolIds());
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const rows = await prisma.usageLog.groupBy({
      by: ["tool"],
      where: { createdAt: { gte: since } },
      _count: { _all: true },
      orderBy: { _count: { tool: "desc" } },
      take: 50,
    });

    return NextResponse.json(
      {
        tools: rows
          .filter((row: PopularToolRow) => enabledToolIds.has(row.tool))
          .map((row: PopularToolRow) => ({
            tool: row.tool,
            count: row._count._all,
          })),
      },
      { headers: noStoreHeaders }
    );
  } catch (error) {
    console.error("Failed to load popular tools:", error);
    return NextResponse.json({ tools: [] }, { headers: noStoreHeaders });
  }
}
