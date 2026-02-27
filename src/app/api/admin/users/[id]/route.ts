import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAdminAuth } from "@/lib/admin/api";
import { ADMIN_PERMISSIONS } from "@/lib/admin/permissions";
import { createAuditLog } from "@/lib/admin/audit";

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.usersRead, async () => {
    const { id } = await params;
    const [user, usageByTool, loginHistory, paymentHistory] = await Promise.all([
      prisma.user.findUnique({
        where: { id },
        include: {
          subscriptions: { orderBy: { createdAt: "desc" }, take: 20 },
          files: { orderBy: { createdAt: "desc" }, take: 25 },
        },
      }),
      prisma.usageLog.groupBy({
        by: ["tool"],
        where: { userId: id },
        _count: { _all: true },
        _sum: { fileSize: true },
      }),
      prisma.loginAttempt.findMany({
        where: { userId: id },
        orderBy: { createdAt: "desc" },
        take: 25,
      }),
      prisma.payment.findMany({
        where: { userId: id },
        orderBy: { createdAt: "desc" },
        take: 25,
      }),
    ]);

    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    return NextResponse.json({
      user,
      usageByTool: usageByTool.map((item: { tool: string; _count: { _all: number }; _sum: { fileSize: number | null } }) => ({
        tool: item.tool,
        count: item._count._all,
        bytes: item._sum.fileSize || 0,
      })),
      loginHistory,
      paymentHistory,
    });
  });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.usersWrite, async (actor) => {
    const { id } = await params;
    await prisma.user.delete({ where: { id } });

    await createAuditLog({
      actorId: actor.id,
      targetUserId: id,
      action: "admin.user.delete",
      entity: "User",
      entityId: id,
      req,
    });

    return NextResponse.json({ success: true });
  });
}
