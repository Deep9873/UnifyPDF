import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type AuditParams = {
  actorId?: string | null;
  targetUserId?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  metadata?: Record<string, unknown> | null;
  req?: NextRequest;
};

export async function createAuditLog(params: AuditParams): Promise<void> {
  const ipAddress =
    params.req?.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    params.req?.headers.get("x-real-ip") ||
    null;
  const userAgent = params.req?.headers.get("user-agent") || null;

  await prisma.auditLog.create({
    data: {
      actorId: params.actorId || null,
      targetUserId: params.targetUserId || null,
      action: params.action,
      entity: params.entity,
      entityId: params.entityId || null,
      metadata: (params.metadata as Prisma.InputJsonValue) || undefined,
      ipAddress,
      userAgent,
    },
  });
}
