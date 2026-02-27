import { NextRequest, NextResponse } from "next/server";
import { SupportTicketSenderType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getUserFromSession } from "@/lib/auth/session";

export async function GET(req: NextRequest) {
  const auth = await getUserFromSession(req);
  if (!auth.ok) {
    return NextResponse.json({ unread: 0 });
  }

  const unread = await prisma.supportTicketMessage.count({
    where: {
      senderType: SupportTicketSenderType.ADMIN,
      readByUserAt: null,
      ticket: { userId: auth.user.id },
    },
  });

  return NextResponse.json({ unread });
}

