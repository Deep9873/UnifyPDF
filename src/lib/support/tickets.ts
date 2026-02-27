import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

export const MAX_TICKET_ATTACHMENTS = 2;
export const MAX_TICKET_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5MB each

const TICKET_UPLOAD_DIR = path.join(process.cwd(), "uploads", "tickets");

export function isAdminRole(role: string | null | undefined): boolean {
  const normalized = String(role || "").toUpperCase();
  return normalized.endsWith("ADMIN");
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^\w.\- ]+/g, "_").trim() || "attachment";
}

export async function ensureTicketUploadDir(): Promise<void> {
  await fs.mkdir(TICKET_UPLOAD_DIR, { recursive: true });
}

export function parseTicketAttachmentFiles(formData: FormData): File[] {
  const list = formData
    .getAll("attachments")
    .filter((value): value is File => value instanceof File && value.size > 0);

  if (list.length > MAX_TICKET_ATTACHMENTS) {
    throw new Error(`MAX_ATTACHMENTS_${MAX_TICKET_ATTACHMENTS}`);
  }

  for (const file of list) {
    if (!file.type.toLowerCase().startsWith("image/")) {
      throw new Error("ATTACHMENTS_IMAGE_ONLY");
    }
    if (file.size > MAX_TICKET_ATTACHMENT_BYTES) {
      throw new Error(`ATTACHMENT_TOO_LARGE_${Math.floor(MAX_TICKET_ATTACHMENT_BYTES / (1024 * 1024))}`);
    }
  }

  return list;
}

export async function saveTicketAttachments(
  files: File[],
  ticketId: string
): Promise<Array<{ originalName: string; mimeType: string; sizeBytes: number; filePath: string }>> {
  if (files.length === 0) return [];
  await ensureTicketUploadDir();

  const ticketDir = path.join(TICKET_UPLOAD_DIR, ticketId);
  await fs.mkdir(ticketDir, { recursive: true });

  const saved: Array<{ originalName: string; mimeType: string; sizeBytes: number; filePath: string }> = [];
  for (const file of files) {
    const ext = path.extname(file.name) || ".bin";
    const clean = sanitizeFilename(path.basename(file.name, ext));
    const fileName = `${Date.now()}-${randomUUID()}-${clean}${ext}`;
    const abs = path.join(ticketDir, fileName);
    await fs.writeFile(abs, Buffer.from(await file.arrayBuffer()));
    const rel = path.relative(process.cwd(), abs).replace(/\\/g, "/");
    saved.push({
      originalName: file.name,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: file.size,
      filePath: rel,
    });
  }

  return saved;
}

export async function deleteTicketFiles(relativePaths: string[]): Promise<void> {
  const unique = [...new Set(relativePaths.filter(Boolean))];
  await Promise.all(
    unique.map(async (rel) => {
      const abs = path.resolve(process.cwd(), rel);
      if (!abs.startsWith(path.resolve(TICKET_UPLOAD_DIR))) return;
      await fs.rm(abs, { force: true }).catch(() => undefined);
    })
  );
}

