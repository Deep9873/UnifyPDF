import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromSession } from "@/lib/auth/session";

export async function GET(req: NextRequest) {
  const auth = await getUserFromSession(req);
  if (!auth.ok) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  return NextResponse.json({
    user: {
      id: auth.user.id,
      email: auth.user.email,
      name: auth.user.name,
      plan: auth.user.plan,
      dailyUses: auth.user.dailyUses,
    },
  });
}

export async function PUT(req: NextRequest) {
  const auth = await getUserFromSession(req);
  if (!auth.ok) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const name = String(body?.name || "").trim();

  if (name.length < 2) {
    return NextResponse.json({ error: "Name must be at least 2 characters." }, { status: 400 });
  }

  const user = await prisma.user.update({
    where: { id: auth.user.id },
    data: { name },
    select: {
      id: true,
      email: true,
      name: true,
      plan: true,
      dailyUses: true,
      adminRole: true,
      status: true,
    },
  });

  return NextResponse.json({ user });
}

