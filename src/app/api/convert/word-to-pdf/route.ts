import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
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

    const pdfBuffer = await fs.readFile(outputPath).catch(() => null);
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
