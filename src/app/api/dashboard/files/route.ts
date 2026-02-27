import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromSession } from "@/lib/auth/session";

export async function GET(req: NextRequest) {
  const auth = await getUserFromSession(req);
  if (!auth.ok) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") || 1));
  const pageSize = Math.max(
    10,
    Math.min(100, Number(req.nextUrl.searchParams.get("pageSize") || 20))
  );

  const [total, items] = await Promise.all([
    prisma.processedFile.count({ where: { userId: auth.user.id } }),
    prisma.processedFile.findMany({
      where: { userId: auth.user.id },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        originalName: true,
        processedName: true,
        toolUsed: true,
        fileSize: true,
        status: true,
        processingMs: true,
        createdAt: true,
        expiresAt: true,
      },
    }),
  ]);

  return NextResponse.json({
    items,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    },
  });
}

