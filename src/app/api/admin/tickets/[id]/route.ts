import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAdminAuth } from "@/lib/admin/api";
import { ADMIN_PERMISSIONS } from "@/lib/admin/permissions";
import { SupportTicketStatus } from "@/lib/db/enums";
import { getTicketDeleteAfterDate } from "@/lib/support/ticket-retention";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.ticketsRead, async () => {
    const { id } = await params;
    const ticket = await prisma.supportTicket.findUnique({
      where: { id },
      select: {
        id: true,
        subject: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            plan: true,
            lastLoginAt: true,
            createdAt: true,
          },
        },
        messages: {
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            senderType: true,
            body: true,
            readByUserAt: true,
            readByAdminAt: true,
            createdAt: true,
            attachments: {
              select: {
                id: true,
                originalName: true,
                mimeType: true,
                sizeBytes: true,
                createdAt: true,
              },
            },
          },
        },
      },
    });

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
    }

    return NextResponse.json({
      ticket: {
        ...ticket,
        deleteAfter:
          ticket.status === SupportTicketStatus.RESOLVED
            ? getTicketDeleteAfterDate(ticket.updatedAt).toISOString()
            : null,
      },
    });
  });
}
