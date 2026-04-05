import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAdminAuth } from "@/lib/admin/api";
import { ADMIN_PERMISSIONS } from "@/lib/admin/permissions";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.toolsWrite, async () => {
    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: "Missing error id." }, { status: 400 });
    }

    await prisma.auditLog.deleteMany({
      where: {
        id,
        entity: "tool_failure",
      },
    });

    return NextResponse.json({ deleted: true });
  });
}
