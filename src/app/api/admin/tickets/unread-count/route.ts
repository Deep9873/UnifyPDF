import { SupportTicketSenderType, SupportTicketStatus } from "@/lib/db/enums";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAdminAuth } from "@/lib/admin/api";
import { ADMIN_PERMISSIONS } from "@/lib/admin/permissions";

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
    let unread = 0;
    try {
      unread = await prisma.supportTicketMessage.count({
        where: {
          senderType: SupportTicketSenderType.USER,
          readByAdminAt: null,
          ticket: { status: { in: [SupportTicketStatus.CREATED, SupportTicketStatus.IN_PROGRESS] } },
        },
      });
    } catch (error) {
      if (!isMissingTableError(error)) throw error;
    }
    return NextResponse.json({ unread });
  });
}
