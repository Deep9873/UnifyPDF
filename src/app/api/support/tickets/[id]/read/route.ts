import { NextRequest, NextResponse } from "next/server";
import { SupportTicketSenderType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getUserFromSession } from "@/lib/auth/session";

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
    select: { id: true },
  });
  if (!ticket) {
    return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
  }

  const now = new Date();
  const result = await prisma.supportTicketMessage.updateMany({
    where: {
      ticketId: ticket.id,
      senderType: SupportTicketSenderType.ADMIN,
      readByUserAt: null,
    },
    data: { readByUserAt: now },
  });

  return NextResponse.json({ success: true, updated: result.count });
}

