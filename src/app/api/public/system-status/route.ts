import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: "maintenance_mode" },
    });

    if (!setting || typeof setting.value !== "object" || setting.value === null) {
      return NextResponse.json({ maintenance: { enabled: false } });
    }

    const value = setting.value as { enabled?: boolean; message?: string };
    return NextResponse.json({
      maintenance: {
        enabled: Boolean(value.enabled),
        message: value.message || "Scheduled maintenance in progress.",
      },
    });
  } catch (error) {
    console.error("System status fallback (DB unavailable):", error);
    return NextResponse.json({ maintenance: { enabled: false } });
  }
}
