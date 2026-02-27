import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAdminAuth } from "@/lib/admin/api";
import { ADMIN_PERMISSIONS } from "@/lib/admin/permissions";
import { createAuditLog } from "@/lib/admin/audit";

export async function GET(req: NextRequest) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.securityRead, async () => {
    const now = new Date();
    const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const suspiciousWindow = new Date(now.getTime() - 60 * 60 * 1000);

    const [failedLoginsToday, recentAttempts, blacklistedIps, recentFailedAttempts, adminSessions, recentAudits] =
      await Promise.all([
        prisma.loginAttempt.count({
          where: { success: false, createdAt: { gte: dayStart } },
        }),
        prisma.loginAttempt.findMany({
          orderBy: { createdAt: "desc" },
          take: 100,
        }),
        prisma.ipBlacklist.findMany({ orderBy: { createdAt: "desc" } }),
        prisma.loginAttempt.findMany({
          where: { success: false, createdAt: { gte: suspiciousWindow } },
          select: { ipAddress: true },
        }),
        prisma.session.count({
          where: {
            user: { adminRole: { not: "NONE" } },
            revokedAt: null,
            expiresAt: { gte: now },
          },
        }),
        prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
      ]);

    const suspiciousCounter = new Map<string, number>();
    for (const row of recentFailedAttempts) {
      if (!row.ipAddress) continue;
      suspiciousCounter.set(row.ipAddress, (suspiciousCounter.get(row.ipAddress) || 0) + 1);
    }
    const suspiciousAlerts = Array.from(suspiciousCounter.entries())
      .filter(([, count]) => count > 10)
      .map(([ipAddress, count]) => ({ ipAddress, count }))
      .sort((a, b) => b.count - a.count);

    return NextResponse.json({
      failedLoginsToday,
      suspiciousAlerts,
      adminSessions,
      blacklistedIps,
      recentAttempts,
      recentAudits,
    });
  });
}

export async function POST(req: NextRequest) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.securityWrite, async (actor) => {
    const body = await req.json().catch(() => null);
    const action = String(body?.action || "");
    const ipAddress = String(body?.ipAddress || "");

    if (!action || !ipAddress) {
      return NextResponse.json({ error: "action and ipAddress are required." }, { status: 400 });
    }

    if (action === "blacklist") {
      const row = await prisma.ipBlacklist.upsert({
        where: { ipAddress },
        create: {
          ipAddress,
          reason: body.reason || "Manual admin block",
          expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
        },
        update: {
          reason: body.reason || "Manual admin block",
          expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
        },
      });

      await createAuditLog({
        actorId: actor.id,
        action: "admin.security.ip_blacklist",
        entity: "IpBlacklist",
        entityId: row.id,
        metadata: { ipAddress },
        req,
      });
      return NextResponse.json({ item: row });
    }

    if (action === "unblacklist") {
      await prisma.ipBlacklist.delete({ where: { ipAddress } });
      await createAuditLog({
        actorId: actor.id,
        action: "admin.security.ip_unblacklist",
        entity: "IpBlacklist",
        metadata: { ipAddress },
        req,
      });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  });
}
