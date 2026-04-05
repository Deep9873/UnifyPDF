import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAdminAuth } from "@/lib/admin/api";
import { ADMIN_PERMISSIONS } from "@/lib/admin/permissions";

export async function GET(req: NextRequest) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.toolsRead, async () => {
    const take = Math.max(10, Math.min(200, Number(req.nextUrl.searchParams.get("take") || 100)));

    const rows = await prisma.auditLog.findMany({
      where: { entity: "tool_failure" },
      orderBy: { createdAt: "desc" },
      take,
      include: {
        actor: {
          select: {
            id: true,
            email: true,
            name: true,
            plan: true,
            adminRole: true,
          },
        },
      },
    });

    return NextResponse.json({
      errors: rows.map((row) => ({
        id: row.id,
        createdAt: row.createdAt,
        ipAddress: row.ipAddress,
        userAgent: row.userAgent,
        user: row.actor,
        metadata: row.metadata,
      })),
    });
  });
}

export async function DELETE(req: NextRequest) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.toolsWrite, async () => {
    const deleteAll = req.nextUrl.searchParams.get("all");
    if (deleteAll !== "1") {
      return NextResponse.json({ error: "Specify all=1 to delete all tool errors." }, { status: 400 });
    }

    const result = await prisma.auditLog.deleteMany({
      where: { entity: "tool_failure" },
    });

    return NextResponse.json({ deleted: result.count });
  });
}
