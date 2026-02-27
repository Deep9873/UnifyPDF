import { NextRequest, NextResponse } from "next/server";
import { Plan, UserStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { withAdminAuth } from "@/lib/admin/api";
import { ADMIN_PERMISSIONS } from "@/lib/admin/permissions";
import { createAuditLog } from "@/lib/admin/audit";

export async function GET(req: NextRequest) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.usersRead, async () => {
    const qp = req.nextUrl.searchParams;
    const page = Math.max(1, Number(qp.get("page") || 1));
    const pageSize = Math.max(10, Math.min(100, Number(qp.get("pageSize") || 20)));
    const q = (qp.get("q") || "").trim();
    const plan = qp.get("plan") as Plan | null;
    const status = qp.get("status") as UserStatus | null;
    const country = (qp.get("country") || "").trim();
    const highUsage = qp.get("highUsage") === "true";

    const where = {
      ...(q
        ? {
            OR: [
              { email: { contains: q, mode: "insensitive" as const } },
              { name: { contains: q, mode: "insensitive" as const } },
            ],
          }
        : {}),
      ...(plan ? { plan } : {}),
      ...(status ? { status } : {}),
      ...(country ? { country: { equals: country, mode: "insensitive" as const } } : {}),
      ...(highUsage ? { dailyUses: { gte: 100 } } : {}),
    };

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          email: true,
          name: true,
          plan: true,
          status: true,
          adminRole: true,
          country: true,
          dailyUses: true,
          lastLoginAt: true,
          createdAt: true,
          _count: {
            select: {
              files: true,
              subscriptions: true,
            },
          },
        },
      }),
    ]);

    return NextResponse.json({
      items: users,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  });
}

export async function POST(req: NextRequest) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.usersWrite, async (actor) => {
    const body = await req.json().catch(() => null);
    if (!body?.email) {
      return NextResponse.json({ error: "email is required." }, { status: 400 });
    }

    const user = await prisma.user.update({
      where: { email: String(body.email).toLowerCase() },
      data: {
        plan: (body.plan as Plan) || Plan.FREE,
        status: (body.status as UserStatus) || UserStatus.ACTIVE,
      },
      select: { id: true, email: true, plan: true, status: true },
    });

    await createAuditLog({
      actorId: actor.id,
      targetUserId: user.id,
      action: "admin.user.update_by_email",
      entity: "User",
      entityId: user.id,
      metadata: { plan: user.plan, status: user.status },
      req,
    });

    return NextResponse.json({ user });
  });
}

