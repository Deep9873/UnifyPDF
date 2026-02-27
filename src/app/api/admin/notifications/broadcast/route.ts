import { NextRequest, NextResponse } from "next/server";
import { NotificationChannel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { withAdminAuth } from "@/lib/admin/api";
import { ADMIN_PERMISSIONS } from "@/lib/admin/permissions";
import { createAuditLog } from "@/lib/admin/audit";

export async function POST(req: NextRequest) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.notificationsSend, async (actor) => {
    const body = await req.json().catch(() => null);
    const segment = String(body?.segment || "");
    const subject = String(body?.subject || "");
    const message = String(body?.message || "");
    const channel = (body?.channel as NotificationChannel) || NotificationChannel.EMAIL;

    if (!segment || !subject || !message) {
      return NextResponse.json(
        { error: "segment, subject and message are required." },
        { status: 400 }
      );
    }

    const campaign = await prisma.notificationCampaign.create({
      data: {
        createdById: actor.id,
        segment,
        subject,
        body: message,
        channel,
        sentAt: new Date(),
      },
    });

    const recipients = await prisma.user.findMany({
      where:
        segment === "all"
          ? {}
          : segment === "pro"
          ? { plan: "PRO" }
          : segment === "free"
          ? { plan: "FREE" }
          : {},
      select: { email: true },
      take: 10000,
    });

    if (channel === NotificationChannel.EMAIL) {
      await prisma.emailDeliveryLog.createMany({
        data: recipients.map((r: { email: string }) => ({
          campaignId: campaign.id,
          recipient: r.email,
          status: "queued",
        })),
      });
    }

    await createAuditLog({
      actorId: actor.id,
      action: "admin.notification.broadcast",
      entity: "NotificationCampaign",
      entityId: campaign.id,
      metadata: { segment, channel, recipientCount: recipients.length },
      req,
    });

    return NextResponse.json({
      campaignId: campaign.id,
      queuedRecipients: recipients.length,
    });
  });
}
