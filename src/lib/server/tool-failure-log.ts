import { prisma } from "@/lib/prisma";

type ToolFailureLogParams = {
  actorId?: string | null;
  tool: string;
  route: string;
  errorMessage: string;
  fileName?: string | null;
  fileSize?: number | null;
  sourceUrl?: string | null;
  metadata?: Record<string, unknown> | null;
  ipAddress?: string | null;
  userAgent?: string | null;
};

export async function logToolFailure(params: ToolFailureLogParams): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId || null,
        action: "tool_failure",
        entity: "tool_failure",
        entityId: null,
        ipAddress: params.ipAddress || null,
        userAgent: params.userAgent || null,
        metadata: {
          tool: params.tool,
          route: params.route,
          errorMessage: params.errorMessage,
          fileName: params.fileName || null,
          fileSize: params.fileSize ?? null,
          sourceUrl: params.sourceUrl || null,
          ...((params.metadata as object) || {}),
        },
      },
    });
  } catch (error) {
    console.error("Failed to write tool failure log:", error);
  }
}

