import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const now = new Date();
    const announcements = await prisma.announcement.findMany({
      where: {
        active: true,
        OR: [{ startsAt: null }, { startsAt: { lte: now } }],
        AND: [{ OR: [{ endsAt: null }, { endsAt: { gte: now } }] }],
      },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: {
        id: true,
        title: true,
        body: true,
        type: true,
        startsAt: true,
        endsAt: true,
      },
    });

    return NextResponse.json({ announcements });
  } catch (error) {
    console.error("Announcements fallback (DB unavailable):", error);
    return NextResponse.json({ announcements: [] });
  }
}
