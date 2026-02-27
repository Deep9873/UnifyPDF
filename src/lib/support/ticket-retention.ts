import { SupportTicketStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { deleteTicketFiles } from "@/lib/support/tickets";

const RESOLVED_RETENTION_MS = 2 * 24 * 60 * 60 * 1000;

export function getTicketDeleteAfterDate(from: Date = new Date()): Date {
  return new Date(from.getTime() + RESOLVED_RETENTION_MS);
}

export async function cleanupResolvedTickets(): Promise<number> {
  const cutoff = new Date(Date.now() - RESOLVED_RETENTION_MS);
  const rows = await prisma.supportTicket.findMany({
    where: {
      status: SupportTicketStatus.RESOLVED,
      updatedAt: { lte: cutoff },
    },
    select: {
      id: true,
      messages: {
        select: {
          attachments: {
            select: {
              filePath: true,
            },
          },
        },
      },
    },
    take: 100,
  });

  if (rows.length === 0) return 0;
  const ids = rows.map((row) => row.id);
  const files = rows.flatMap((row) => row.messages.flatMap((msg) => msg.attachments.map((a) => a.filePath)));

  await prisma.supportTicket.deleteMany({
    where: {
      id: { in: ids },
    },
  });
  await deleteTicketFiles(files);
  return ids.length;
}
