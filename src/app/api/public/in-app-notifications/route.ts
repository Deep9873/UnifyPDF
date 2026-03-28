import { NotificationChannel } from "@/lib/db/enums";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromSession } from "@/lib/auth/session";

export async function GET(req: NextRequest) {
  try {
    const auth = await getUserFromSession(req);
    const segments = ["all"];

    if (auth.ok) {
      if (auth.user.plan === "PRO") segments.push("pro");
      if (auth.user.plan === "FREE") segments.push("free");
    }

    const items = await prisma.notificationCampaign.findMany({
      where: {
        channel: NotificationChannel.IN_APP,
        segment: { in: segments },
        sentAt: { not: null },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        subject: true,
        body: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ items });
  } catch (error) {
    console.error("In-app notification fallback (DB unavailable):", error);
    return NextResponse.json({ items: [] });
  }
}
