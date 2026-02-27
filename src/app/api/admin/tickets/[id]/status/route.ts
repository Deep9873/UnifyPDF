import { SupportTicketStatus } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAdminAuth } from "@/lib/admin/api";
import { ADMIN_PERMISSIONS } from "@/lib/admin/permissions";
import { createAuditLog } from "@/lib/admin/audit";
import { deleteTicketFiles } from "@/lib/support/tickets";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.ticketsWrite, async (actor) => {
    const { id } = await params;
    const body = await req.json().catch(() => null);
    const statusRaw = String(body?.status || "").toUpperCase();

    if (!["CREATED", "IN_PROGRESS", "RESOLVED"].includes(statusRaw)) {
      return NextResponse.json(
        { error: "Status must be CREATED, IN_PROGRESS, or RESOLVED." },
        { status: 400 }
      );
    }
    const status = statusRaw as SupportTicketStatus;

    const ticket = await prisma.supportTicket.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        status: true,
        messages: {
          select: {
            attachments: { select: { filePath: true } },
          },
        },
      },
    });

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
    }

    if (status === SupportTicketStatus.RESOLVED) {
      const files = ticket.messages.flatMap((m) => m.attachments.map((a) => a.filePath));
      await prisma.supportTicket.delete({ where: { id: ticket.id } });
      await deleteTicketFiles(files);

      await createAuditLog({
        actorId: actor.id,
        targetUserId: ticket.userId,
        action: "admin.ticket.resolve_delete",
        entity: "SupportTicket",
        entityId: ticket.id,
        metadata: { previousStatus: ticket.status },
        req,
      });

      return NextResponse.json({ success: true, deleted: true });
    }

    const updated = await prisma.supportTicket.update({
      where: { id: ticket.id },
      data: { status },
      select: { id: true, status: true },
    });

    await createAuditLog({
      actorId: actor.id,
      targetUserId: ticket.userId,
      action: "admin.ticket.status",
      entity: "SupportTicket",
      entityId: ticket.id,
      metadata: { from: ticket.status, to: status },
      req,
    });

    return NextResponse.json({ success: true, ticket: updated });
  });
}

