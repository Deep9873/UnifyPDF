import { SupportTicketSenderType, SupportTicketStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAdminAuth } from "@/lib/admin/api";
import { ADMIN_PERMISSIONS } from "@/lib/admin/permissions";
import { createAuditLog } from "@/lib/admin/audit";

function sanitizeBody(value: string): string {
  return value.replace(/\r/g, "").trim();
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.ticketsWrite, async (actor) => {
    const { id } = await params;
    const body = await req.json().catch(() => null);
    const message = sanitizeBody(String(body?.message || ""));
    if (message.length < 2 || message.length > 5000) {
      return NextResponse.json(
        { error: "Reply must be between 2 and 5000 characters." },
        { status: 400 }
      );
    }

    const ticket = await prisma.supportTicket.findUnique({
      where: { id },
      select: { id: true, userId: true, status: true },
    });
    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
    }

    await prisma.$transaction([
      prisma.supportTicketMessage.create({
        data: {
          ticketId: ticket.id,
          senderType: SupportTicketSenderType.ADMIN,
          senderUserId: actor.id,
          body: message,
          readByAdminAt: new Date(),
          readByUserAt: null,
        },
      }),
      prisma.supportTicket.update({
        where: { id: ticket.id },
        data: { status: SupportTicketStatus.IN_PROGRESS },
      }),
    ]);

    await createAuditLog({
      actorId: actor.id,
      targetUserId: ticket.userId,
      action: "admin.ticket.reply",
      entity: "SupportTicket",
      entityId: ticket.id,
      metadata: { length: message.length },
      req,
    });

    return NextResponse.json({ success: true });
  });
}

