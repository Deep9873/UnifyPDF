import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAdminAuth } from "@/lib/admin/api";
import { ADMIN_PERMISSIONS } from "@/lib/admin/permissions";
import { createAuditLog } from "@/lib/admin/audit";

function toCsv(rows: Array<Record<string, string | number | null | undefined>>): string {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const lines = [headers.join(",")];
  for (const row of rows) {
    const values = headers.map((key) => {
      const value = row[key];
      const escaped = String(value ?? "").replace(/"/g, "\"\"");
      return `"${escaped}"`;
    });
    lines.push(values.join(","));
  }
  return lines.join("\n");
}

export async function GET(req: NextRequest) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.analyticsRead, async (actor) => {
    const type = req.nextUrl.searchParams.get("type") || "usage";
    let csv = "";
    let filename = "analytics.csv";

    if (type === "usage") {
      const rows = await prisma.usageLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 5000,
      });
      csv = toCsv(
        rows.map((r: {
          id: string;
          userId: string | null;
          tool: string;
          fileSize: number;
          country: string | null;
          device: string | null;
          source: string | null;
          ip: string | null;
          createdAt: Date;
        }) => ({
          id: r.id,
          userId: r.userId,
          tool: r.tool,
          fileSize: r.fileSize,
          country: r.country,
          device: r.device,
          source: r.source,
          ip: r.ip,
          createdAt: r.createdAt.toISOString(),
        }))
      );
      filename = "usage-analytics.csv";
    } else if (type === "payments") {
      const rows = await prisma.payment.findMany({
        orderBy: { createdAt: "desc" },
        take: 5000,
      });
      csv = toCsv(
        rows.map((r: {
          id: string;
          userId: string;
          status: string;
          amountCents: number;
          currency: string;
          refundedAmountCents: number;
          createdAt: Date;
        }) => ({
          id: r.id,
          userId: r.userId,
          status: r.status,
          amountCents: r.amountCents,
          currency: r.currency,
          refundedAmountCents: r.refundedAmountCents,
          createdAt: r.createdAt.toISOString(),
        }))
      );
      filename = "payments-analytics.csv";
    } else {
      return NextResponse.json({ error: "Unsupported export type." }, { status: 400 });
    }

    await createAuditLog({
      actorId: actor.id,
      action: "admin.analytics.export_csv",
      entity: "Analytics",
      metadata: { type, filename },
      req,
    });

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  });
}
