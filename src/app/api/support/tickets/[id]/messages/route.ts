import { NextRequest, NextResponse } from "next/server";
import { SupportTicketSenderType, SupportTicketStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getUserFromSession } from "@/lib/auth/session";
import {
  MAX_TICKET_ATTACHMENTS,
  parseTicketAttachmentFiles,
  saveTicketAttachments,
} from "@/lib/support/tickets";

export const runtime = "nodejs";

function sanitizeBody(value: string): string {
  return value.replace(/\r/g, "").trim();
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await getUserFromSession(req);
  if (!auth.ok) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await params;
  const ticket = await prisma.supportTicket.findFirst({
    where: { id, userId: auth.user.id },
    select: { id: true, status: true },
  });
  if (!ticket) {
    return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
  }
  if (ticket.status === SupportTicketStatus.RESOLVED) {
    return NextResponse.json({ error: "Ticket is already resolved." }, { status: 400 });
  }

  const formData = await req.formData();
  const body = sanitizeBody(String(formData.get("message") || ""));
  if (body.length < 2 || body.length > 5000) {
    return NextResponse.json(
      { error: "Message must be between 2 and 5000 characters." },
      { status: 400 }
    );
  }

  let files: File[] = [];
  try {
    files = parseTicketAttachmentFiles(formData);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid attachments.";
    if (message.startsWith("MAX_ATTACHMENTS_")) {
      return NextResponse.json({ error: "Maximum 2 images allowed." }, { status: 400 });
    }
    if (message === "ATTACHMENTS_IMAGE_ONLY") {
      return NextResponse.json({ error: "Only image attachments are allowed." }, { status: 400 });
    }
    if (message.startsWith("ATTACHMENT_TOO_LARGE_")) {
      return NextResponse.json({ error: "Each attachment must be <= 5MB." }, { status: 413 });
    }
    return NextResponse.json({ error: "Invalid attachments." }, { status: 400 });
  }

  if (files.length > 0) {
    const existingAttachmentCount = await prisma.supportTicketAttachment.count({
      where: {
        message: {
          ticketId: ticket.id,
        },
      },
    });
    if (existingAttachmentCount + files.length > MAX_TICKET_ATTACHMENTS) {
      return NextResponse.json(
        { error: "Maximum 2 images allowed per ticket." },
        { status: 400 }
      );
    }
  }

  const attachments = await saveTicketAttachments(files, ticket.id);
  await prisma.$transaction([
    prisma.supportTicketMessage.create({
      data: {
        ticketId: ticket.id,
        senderType: SupportTicketSenderType.USER,
        senderUserId: auth.user.id,
        body,
        readByUserAt: new Date(),
        attachments: {
          createMany: {
            data: attachments,
          },
        },
      },
    }),
    prisma.supportTicket.update({
      where: { id: ticket.id },
      data: {
        status:
          ticket.status === SupportTicketStatus.CREATED
            ? SupportTicketStatus.CREATED
            : SupportTicketStatus.IN_PROGRESS,
      },
      select: { id: true },
    }),
  ]);

  return NextResponse.json({ success: true });
}
