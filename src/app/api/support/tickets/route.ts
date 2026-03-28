import { NextRequest, NextResponse } from "next/server";
import { SupportTicketSenderType, SupportTicketStatus } from "@/lib/db/enums";
import { prisma } from "@/lib/prisma";
import { getUserFromSession } from "@/lib/auth/session";
import { parseTicketAttachmentFiles, saveTicketAttachments } from "@/lib/support/tickets";
import { cleanupResolvedTickets } from "@/lib/support/ticket-retention";

export const runtime = "nodejs";

type TicketListRow = {
  id: string;
  subject: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  messages: Array<{
    senderType: string;
    body: string;
    createdAt: Date;
    readByUserAt: Date | null;
  }>;
  _count: {
    messages: number;
  };
};

function sanitizeSubject(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function sanitizeBody(value: string): string {
  return value.replace(/\r/g, "").trim();
}

function isMissingTableError(error: unknown): boolean {
  return Boolean(
    error &&
      typeof error === "object" &&
      "code" in error &&
      (error as { code?: string }).code === "P2021"
  );
}

export async function GET(req: NextRequest) {
  const auth = await getUserFromSession(req);
  if (!auth.ok) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  try {
    await cleanupResolvedTickets();
    const tickets = await prisma.supportTicket.findMany({
      where: { userId: auth.user.id },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        subject: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        messages: {
          select: {
            id: true,
            senderType: true,
            body: true,
            createdAt: true,
            readByUserAt: true,
          },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
        _count: {
          select: {
            messages: {
              where: {
                senderType: SupportTicketSenderType.ADMIN,
                readByUserAt: null,
              },
            },
          },
        },
      },
    });

    return NextResponse.json({
      tickets: tickets.map((ticket: TicketListRow) => ({
        id: ticket.id,
        subject: ticket.subject,
        status: ticket.status,
        createdAt: ticket.createdAt,
        updatedAt: ticket.updatedAt,
        unreadCount: ticket._count.messages,
        lastMessage: ticket.messages[0]
          ? {
              senderType: ticket.messages[0].senderType,
              body: ticket.messages[0].body,
              createdAt: ticket.messages[0].createdAt,
            }
          : null,
      })),
    });
  } catch (error) {
    if (isMissingTableError(error)) {
      return NextResponse.json(
        { error: "Support system is initializing. Please retry in a moment." },
        { status: 503 }
      );
    }
    throw error;
  }
}

export async function POST(req: NextRequest) {
  const auth = await getUserFromSession(req);
  if (!auth.ok) {
    return NextResponse.json({ error: "Please login to create support ticket." }, { status: 401 });
  }

  const formData = await req.formData();
  const subject = sanitizeSubject(String(formData.get("subject") || ""));
  const body = sanitizeBody(String(formData.get("message") || ""));

  if (subject.length < 6 || subject.length > 120) {
    return NextResponse.json(
      { error: "Subject must be between 6 and 120 characters." },
      { status: 400 }
    );
  }
  if (body.length < 10 || body.length > 5000) {
    return NextResponse.json(
      { error: "Message must be between 10 and 5000 characters." },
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

  const ticket = await prisma.supportTicket.create({
    data: {
      userId: auth.user.id,
      subject,
      status: SupportTicketStatus.CREATED,
    },
    select: { id: true },
  });

  const attachments = await saveTicketAttachments(files, ticket.id);

  await prisma.supportTicketMessage.create({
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
  });

  return NextResponse.json({ success: true, ticketId: ticket.id });
}
