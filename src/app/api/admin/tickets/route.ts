import { SupportTicketSenderType, SupportTicketStatus } from "@/lib/db/enums";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAdminAuth } from "@/lib/admin/api";
import { ADMIN_PERMISSIONS } from "@/lib/admin/permissions";
import { cleanupResolvedTickets, getTicketDeleteAfterDate } from "@/lib/support/ticket-retention";

function isMissingTableError(error: unknown): boolean {
  return Boolean(
    error &&
      typeof error === "object" &&
      "code" in error &&
      (error as { code?: string }).code === "P2021"
  );
}

export async function GET(req: NextRequest) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.ticketsRead, async () => {
    const statusParam = String(req.nextUrl.searchParams.get("status") || "open").toUpperCase();
    const where =
      statusParam === "ALL"
        ? {}
        : statusParam === "CREATED" || statusParam === "IN_PROGRESS" || statusParam === "RESOLVED"
        ? { status: statusParam as SupportTicketStatus }
        : { status: { in: [SupportTicketStatus.CREATED, SupportTicketStatus.IN_PROGRESS] } };

    let tickets: Array<{
      id: string;
      subject: string;
      status: SupportTicketStatus;
      createdAt: Date;
      updatedAt: Date;
      user: { id: string; email: string; name: string | null; plan: "FREE" | "PRO" };
      messages: Array<{ body: string; senderType: SupportTicketSenderType; createdAt: Date }>;
      _count: { messages: number };
    }> = [];
    let unread = 0;

    try {
      await cleanupResolvedTickets();
      [tickets, unread] = await Promise.all([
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
    } catch (error) {
      if (!isMissingTableError(error)) throw error;
    }

    return NextResponse.json({
      unread,
      tickets: tickets.map((ticket) => ({
        ...ticket,
        unreadCount: ticket._count.messages,
        lastMessage: ticket.messages[0] || null,
        deleteAfter:
          ticket.status === SupportTicketStatus.RESOLVED
            ? getTicketDeleteAfterDate(ticket.updatedAt).toISOString()
            : null,
      })),
    });
  });
}
