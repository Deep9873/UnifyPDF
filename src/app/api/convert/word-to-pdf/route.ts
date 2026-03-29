import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { getUserFromSession } from "@/lib/auth/session";
import { runWithProcessingQueue } from "@/lib/security/processing-queue";
import { getPlanMaxUploadBytes, getPlanMaxUploadError } from "@/lib/server/upload-limits";
import { queueBusyResponse } from "@/lib/security/queue-busy-response";
import { getEnvInt } from "@/lib/server/runtime-env";
import { enforceUsageLimitForRequest } from "@/lib/usage/anonymous-limit";
import { resolveToolAccessPlan } from "@/lib/subscription/tool-access";
import { buildProcessingCacheKey, readProcessingCache, writeProcessingCache } from "@/lib/server/processing-cache";
import {
  convertWithLibreOffice,
  LIBREOFFICE_SETUP_MESSAGE,
} from "@/lib/conversion/libreoffice";

export const runtime = "nodejs";

const CONVERT_TIMEOUT_MS = getEnvInt("PDF_TOOL_TIMEOUT_LIBREOFFICE_MS", 240_000, 30_000, 600_000);

const SUPPORTED_EXTENSIONS = new Set([".docx", ".doc", ".txt", ".rtf", ".odt"]);

function sanitizeBaseName(filename: string): string {
  const base = path.parse(filename).name || "document";
  return base.replace(/[^\w.\- ]+/g, "_").trim() || "document";
}

function sanitizeWinAnsiText(input: string): string {
  return input
    .replace(/\r/g, "")
    .replace(/[^\u0009\u000A\u000D\u0020-\u00FF]/g, " ");
}

async function fallbackTextPdf(file: File, ext: string): Promise<Buffer | null> {
  let text = "";
  if (ext === ".txt" || ext === ".rtf") {
    text = await file.text();
  } else if (ext === ".docx") {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    text = result.value || "";
  } else {
    return null;
  }

  const normalized = sanitizeWinAnsiText(text).trim();
  if (!normalized) return null;

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const fontSize = 11;
  const margin = 50;
  const lineHeight = fontSize * 1.45;
  const maxChars = 110;
  let page = pdf.addPage();
  let { height } = page.getSize();
  let y = height - margin;

  for (const rawLine of normalized.split("\n")) {
    const line = rawLine.trimEnd();
    if (!line) {
      y -= lineHeight;
      if (y < margin) {
        page = pdf.addPage();
        height = page.getSize().height;
        y = height - margin;
      }
      continue;
    }

    for (let i = 0; i < line.length; i += maxChars) {
      const chunk = line.slice(i, i + maxChars);
      if (y < margin) {
        page = pdf.addPage();
        height = page.getSize().height;
        y = height - margin;
      }
      page.drawText(chunk, {
        x: margin,
        y,
        size: fontSize,
        font,
        color: rgb(0.1, 0.1, 0.1),
      });
      y -= lineHeight;
    }
  }

  const bytes = await pdf.save();
  return Buffer.from(bytes);
}

export async function POST(req: NextRequest) {
  const usageBlocked = await enforceUsageLimitForRequest(req);
  if (usageBlocked) return usageBlocked;

  const auth = await getUserFromSession(req);
  const queueTier = resolveToolAccessPlan({
    isAuthenticated: auth.ok,
    storedPlan: auth.ok ? auth.user.plan : "FREE",
  });

  let tempRoot = "";
  try {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "unifypdf-word-pdf-"));
    const formData = await req.formData();
    const file = formData.get("file");
    const priorityRaw = String(
      formData.get("priorityProcessing") || req.headers.get("x-priority-processing") || ""
    ).toLowerCase();
    const priorityRequested =
      queueTier === "PRO" &&
      (priorityRaw === "1" || priorityRaw === "true" || priorityRaw === "yes" || priorityRaw === "on");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    if (file.size <= 0) {
      return NextResponse.json({ error: "Uploaded file is empty." }, { status: 400 });
    }

    const maxSize = getPlanMaxUploadBytes(queueTier, auth.ok);
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: getPlanMaxUploadError(queueTier, auth.ok) },
        { status: 413 }
      );
    }

    const ext = path.extname(file.name).toLowerCase();
    if (!SUPPORTED_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        { error: "Only .doc, .docx, .txt, .rtf, and .odt files are supported." },
        { status: 400 }
      );
    }

    const baseName = sanitizeBaseName(file.name);
    const inputPath = path.join(tempRoot, `${baseName}${ext}`);
    const outputPath = path.join(tempRoot, `${baseName}.pdf`);
    const inputBuffer = Buffer.from(await file.arrayBuffer());
    const cacheKey = buildProcessingCacheKey("word-to-pdf:v3", ext, inputBuffer);
    const cachedPdf = await readProcessingCache(cacheKey);
    if (cachedPdf) {
      return new NextResponse(cachedPdf as unknown as BodyInit, {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${baseName}.pdf"`,
          "Cache-Control": "no-store",
          "X-Processing-Cache": "hit",
        },
      });
    }

    await fs.writeFile(inputPath, inputBuffer);

    let pdfBuffer: Buffer | null = null;
    try {
      await runWithProcessingQueue(queueTier, { priority: priorityRequested }, async () => {
        await convertWithLibreOffice({
          inputPath,
          outputDir: tempRoot,
          expectedOutputPath: outputPath,
          attempts: [{ convertTo: "pdf:writer_pdf_Export" }, { convertTo: "pdf" }],
          timeoutMs: CONVERT_TIMEOUT_MS,
          retriesPerCandidate: 2,
        });
      });

      if (await fs.stat(outputPath).catch(() => null)) {
        pdfBuffer = await fs.readFile(outputPath);
      } else {
        throw new Error("NO_OUTPUT_FILE");
      }
    } catch (conversionError) {
      const conversionMessage =
        conversionError instanceof Error ? conversionError.message : "CONVERSION_FAILED";
      if (conversionMessage === "QUEUE_FULL" || conversionMessage === "QUEUE_TIMEOUT") {
        throw conversionError;
      }

      const fallback = await fallbackTextPdf(file, ext).catch(() => null);
      if (fallback) {
        pdfBuffer = fallback;
      } else {
        throw conversionError;
      }
    }

    if (!pdfBuffer) {
      throw new Error("NO_OUTPUT_FILE");
    }

    await writeProcessingCache(cacheKey, pdfBuffer);

    return new NextResponse(pdfBuffer as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${baseName}.pdf"`,
        "Cache-Control": "no-store",
        "X-Processing-Cache": "miss",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Conversion failed.";
    if (message === "QUEUE_FULL" || message === "QUEUE_TIMEOUT") {
      return queueBusyResponse();
    }
    if (message === LIBREOFFICE_SETUP_MESSAGE || message.includes("ENOENT")) {
      return NextResponse.json(
        { error: "LibreOffice is not available on server. Please configure LIBREOFFICE_PATH." },
        { status: 500 }
      );
    }
    if (message === "NO_OUTPUT_FILE") {
      return NextResponse.json(
        { error: "Conversion output was not generated. Try a different file format." },
        { status: 500 }
      );
    }
    console.error("Word to PDF conversion error:", message);
    return NextResponse.json(
      { error: `Conversion failed. ${message.slice(0, 220)}` },
      { status: 500 }
    );
  } finally {
    if (tempRoot) {
      await fs.rm(tempRoot, { recursive: true, force: true });
    }
  }
}
