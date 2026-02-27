import { SupportTicketSenderType } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAdminAuth } from "@/lib/admin/api";
import { ADMIN_PERMISSIONS } from "@/lib/admin/permissions";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.ticketsWrite, async () => {
    const { id } = await params;
    const ticket = await prisma.supportTicket.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
    }

    const now = new Date();
    const updated = await prisma.supportTicketMessage.updateMany({
      where: {
        ticketId: id,
        senderType: SupportTicketSenderType.USER,
        readByAdminAt: null,
      },
      data: { readByAdminAt: now },
    });

    return NextResponse.json({ success: true, updated: updated.count });
  });
}

