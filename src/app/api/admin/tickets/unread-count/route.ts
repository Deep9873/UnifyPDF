import { SupportTicketSenderType, SupportTicketStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAdminAuth } from "@/lib/admin/api";
import { ADMIN_PERMISSIONS } from "@/lib/admin/permissions";

export async function GET(req: NextRequest) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.ticketsRead, async () => {
    const unread = await prisma.supportTicketMessage.count({
      where: {
        senderType: SupportTicketSenderType.USER,
        readByAdminAt: null,
        ticket: { status: { in: [SupportTicketStatus.CREATED, SupportTicketStatus.IN_PROGRESS] } },
      },
    });
    return NextResponse.json({ unread });
  });
}

