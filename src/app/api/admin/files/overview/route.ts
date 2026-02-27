import { NextRequest, NextResponse } from "next/server";
import { Prisma, ProcessingStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { withAdminAuth } from "@/lib/admin/api";
import { ADMIN_PERMISSIONS } from "@/lib/admin/permissions";

export async function GET(req: NextRequest) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.toolsRead, async () => {
    const days = Math.max(7, Math.min(365, Number(req.nextUrl.searchParams.get("days") || 30)));
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const [
      storage,
      failedFiles,
      avgProcessing,
      toolUsage,
      autoDeleteLogs,
      fileSizeDistribution,
      abnormalUsage,
    ] = await Promise.all([
      prisma.processedFile.aggregate({
        _sum: { fileSize: true },
        _count: { _all: true },
      }),
      prisma.processedFile.count({
        where: { status: ProcessingStatus.FAILED, createdAt: { gte: since } },
      }),
      prisma.$queryRaw<Array<{ tool: string; avg_ms: number }>>(Prisma.sql`
        SELECT "toolUsed" AS tool, COALESCE(AVG("processingMs"), 0)::float AS avg_ms
        FROM processed_files
        WHERE "createdAt" >= ${since}
        GROUP BY 1
      `),
      prisma.$queryRaw<Array<{ tool: string; count: bigint }>>(Prisma.sql`
        SELECT "toolUsed" AS tool, COUNT(*)::bigint AS count
        FROM processed_files
        WHERE "createdAt" >= ${since}
        GROUP BY 1
        ORDER BY count DESC
      `),
      prisma.fileLifecycleLog.findMany({
        where: { event: "auto_deleted" },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.$queryRaw<Array<{ bucket: string; count: bigint }>>(Prisma.sql`
        SELECT
          CASE
            WHEN "fileSize" < 1048576 THEN '<1MB'
            WHEN "fileSize" < 10485760 THEN '1-10MB'
            WHEN "fileSize" < 52428800 THEN '10-50MB'
            WHEN "fileSize" < 104857600 THEN '50-100MB'
            ELSE '100MB+'
          END AS bucket,
          COUNT(*)::bigint AS count
        FROM processed_files
        WHERE "createdAt" >= ${since}
        GROUP BY 1
      `),
      prisma.$queryRaw<Array<{ user_id: string; total_requests: bigint }>>(Prisma.sql`
        SELECT COALESCE("userId",'anonymous') AS user_id, COUNT(*)::bigint AS total_requests
        FROM usage_logs
        WHERE "createdAt" >= NOW() - INTERVAL '1 hour'
        GROUP BY 1
        HAVING COUNT(*) > 200
      `),
    ]);

    return NextResponse.json({
      storageUsedBytes: storage._sum.fileSize || 0,
      totalFiles: storage._count._all || 0,
      failedFiles,
      averageProcessingMsByTool: avgProcessing.map((r: { tool: string; avg_ms: number }) => ({
        tool: r.tool,
        avgMs: Number(r.avg_ms.toFixed(2)),
      })),
      toolUsage: toolUsage.map((r: { tool: string; count: bigint }) => ({ tool: r.tool, count: Number(r.count) })),
      autoDeleteLogs,
      fileSizeDistribution: fileSizeDistribution.map((r: { bucket: string; count: bigint }) => ({
        bucket: r.bucket,
        count: Number(r.count),
      })),
      abnormalUsage,
    });
  });
}
