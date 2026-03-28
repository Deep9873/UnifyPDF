import { NextRequest, NextResponse } from "next/server";
import { SupportTicketSenderType } from "@/lib/db/enums";
import { prisma } from "@/lib/prisma";
import { getUserFromSession } from "@/lib/auth/session";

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
    return NextResponse.json({ unread: 0 });
  }

  let unread = 0;
  try {
    unread = await prisma.supportTicketMessage.count({
      where: {
        senderType: SupportTicketSenderType.ADMIN,
        readByUserAt: null,
        ticket: { userId: auth.user.id },
      },
    });
  } catch (error) {
    if (!isMissingTableError(error)) throw error;
  }

  return NextResponse.json({ unread });
}
