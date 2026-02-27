import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromSession } from "@/lib/auth/session";
import { isAdminRole } from "@/lib/support/tickets";

export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; attachmentId: string }> }
) {
  const auth = await getUserFromSession(req);
  if (!auth.ok) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id, attachmentId } = await params;
  const canAdmin = isAdminRole(auth.user.adminRole);

  const attachment = await prisma.supportTicketAttachment.findFirst({
    where: {
      id: attachmentId,
      message: {
        ticket: canAdmin ? { id } : { id, userId: auth.user.id },
      },
    },
    select: {
      originalName: true,
      mimeType: true,
      filePath: true,
    },
  });

  if (!attachment) {
    return NextResponse.json({ error: "Attachment not found." }, { status: 404 });
  }

  const root = path.resolve(process.cwd(), "uploads", "tickets");
  const abs = path.resolve(process.cwd(), attachment.filePath);
  if (!abs.startsWith(root)) {
    return NextResponse.json({ error: "Invalid attachment path." }, { status: 400 });
  }

  const content = await fs.readFile(abs).catch(() => null);
  if (!content) {
    return NextResponse.json({ error: "Attachment file missing." }, { status: 404 });
  }

  return new NextResponse(content as unknown as BodyInit, {
    status: 200,
    headers: {
      "Content-Type": attachment.mimeType || "application/octet-stream",
      "Content-Disposition": `inline; filename="${attachment.originalName.replace(/"/g, "'")}"`,
      "Cache-Control": "private, no-store",
    },
  });
}

