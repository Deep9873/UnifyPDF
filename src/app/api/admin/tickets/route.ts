import { SupportTicketSenderType, SupportTicketStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAdminAuth } from "@/lib/admin/api";
import { ADMIN_PERMISSIONS } from "@/lib/admin/permissions";

export async function GET(req: NextRequest) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.ticketsRead, async () => {
    const statusParam = String(req.nextUrl.searchParams.get("status") || "open").toUpperCase();
    const where =
      statusParam === "ALL"
        ? {}
        : statusParam === "CREATED" || statusParam === "IN_PROGRESS" || statusParam === "RESOLVED"
        ? { status: statusParam as SupportTicketStatus }
        : { status: { in: [SupportTicketStatus.CREATED, SupportTicketStatus.IN_PROGRESS] } };

    const [tickets, unread] = await Promise.all([
      prisma.supportTicket.findMany({
        where,
        orderBy: { updatedAt: "desc" },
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
            },
          },
          messages: {
            orderBy: { createdAt: "desc" },
            take: 1,
            select: {
              body: true,
              senderType: true,
              createdAt: true,
            },
          },
          _count: {
            select: {
              messages: {
                where: {
                  senderType: SupportTicketSenderType.USER,
                  readByAdminAt: null,
                },
              },
            },
          },
        },
      }),
      prisma.supportTicketMessage.count({
        where: {
          senderType: SupportTicketSenderType.USER,
          readByAdminAt: null,
          ticket: { status: { in: [SupportTicketStatus.CREATED, SupportTicketStatus.IN_PROGRESS] } },
        },
      }),
    ]);

    return NextResponse.json({
      unread,
      tickets: tickets.map((ticket) => ({
        ...ticket,
        unreadCount: ticket._count.messages,
        lastMessage: ticket.messages[0] || null,
      })),
    });
  });
}

