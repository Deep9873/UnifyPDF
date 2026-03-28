import { NextRequest, NextResponse } from "next/server";
import { ProcessingStatus } from "@/lib/db/enums";
import { prisma } from "@/lib/prisma";
import { getUserFromSession } from "@/lib/auth/session";
import {
  attachAnonymousDeviceCookie,
  getDeviceIdFromRequest,
} from "@/lib/usage/anonymous-limit";

const FILE_RETENTION_MS = 30 * 60 * 1000; // 30 minutes
type PrismaTransactionClient = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function sanitizeTool(tool: string): string {
  return tool.replace(/[^\w-]/g, "").slice(0, 64) || "unknown";
}

function sanitizeName(name: string): string {
  return name.replace(/[^\w.\- ()]/g, "_").slice(0, 180) || "document";
}

export async function POST(req: NextRequest) {
  const auth = await getUserFromSession(req);
  const body = await req.json().catch(() => null);
  const tool = sanitizeTool(String(body?.tool || "unknown"));
  const inputName = sanitizeName(String(body?.inputName || "document.pdf"));
  const inputSize = Math.max(0, Number(body?.inputSize || 0));
  const outputSize = Math.max(0, Number(body?.outputSize || 0));
  const processingMs = Math.max(0, Number(body?.processingMs || 0));
  const success = body?.success !== false;
  const today = startOfToday();

  if (!auth.ok) {
    if (success) {
      await prisma.usageLog.create({
        data: {
          userId: null,
          tool,
          fileSize: outputSize > 0 ? outputSize : inputSize,
          source: "anonymous",
          device: getDeviceIdFromRequest(req),
          ip:
            req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
            req.headers.get("x-real-ip") ||
            null,
        },
      });
    }

    const res = NextResponse.json({ ok: true, anonymous: true });
    attachAnonymousDeviceCookie(req, res);
    return res;
  }

  await prisma.$transaction(async (tx: PrismaTransactionClient) => {
    const currentUser = await tx.user.findUnique({
      where: { id: auth.user.id },
      select: { dailyUses: true, dailyResetAt: true },
    });
    if (!currentUser) return;

    const needsReset = currentUser.dailyResetAt < today;
    const nextUses = (needsReset ? 0 : currentUser.dailyUses) + (success ? 1 : 0);

    await tx.user.update({
      where: { id: auth.user.id },
      data: {
        dailyResetAt: needsReset ? today : currentUser.dailyResetAt,
        dailyUses: nextUses,
        lastSeenAt: new Date(),
      },
    });

    await tx.usageLog.create({
      data: {
        userId: auth.user.id,
        tool,
        fileSize: inputSize,
        source: "dashboard",
        ip:
          req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
          req.headers.get("x-real-ip") ||
          null,
      },
    });

    await tx.processedFile.create({
      data: {
        userId: auth.user.id,
        originalName: inputName,
        processedName: success ? `${inputName}.out` : null,
        toolUsed: tool,
        fileSize: inputSize,
        processingMs: processingMs > 0 ? processingMs : null,
        status: success ? ProcessingStatus.COMPLETED : ProcessingStatus.FAILED,
        expiresAt: new Date(Date.now() + FILE_RETENTION_MS),
        errorMessage: success ? null : "Processing failed.",
      },
    });
  });

  return NextResponse.json({ ok: true });
}
