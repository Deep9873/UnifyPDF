import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { enforceUsageLimitForRequest } from "@/lib/usage/anonymous-limit";
import {
  convertWithLibreOffice,
  LIBREOFFICE_SETUP_MESSAGE,
} from "@/lib/conversion/libreoffice";
import { getUserFromSession } from "@/lib/auth/session";
import { runWithProcessingQueue } from "@/lib/security/processing-queue";
import { getPlanMaxUploadBytes, getPlanMaxUploadError } from "@/lib/server/upload-limits";
import { queueBusyResponse } from "@/lib/security/queue-busy-response";
import { getEnvInt } from "@/lib/server/runtime-env";
import { resolveToolAccessPlan } from "@/lib/subscription/tool-access";
import { buildProcessingCacheKey, readProcessingCache, writeProcessingCache } from "@/lib/server/processing-cache";
import { extractPdfTextPages } from "@/lib/server/pdf-text";
import { logToolFailure } from "@/lib/server/tool-failure-log";
import { CloudmersiveError, convertPdfWithCloudmersive } from "@/lib/server/cloudmersive";
import { AdobePdfServicesError, exportPdfWithAdobe } from "@/lib/server/adobe-pdf-services";
import { getPdfExportProviderOrder } from "@/lib/server/pdf-export-provider";

export const runtime = "nodejs";

const LIBREOFFICE_CONVERT_TIMEOUT_MS = getEnvInt(
  "PDF_TOOL_TIMEOUT_LIBREOFFICE_MS",
  240_000,
  30_000,
  600_000
);

const CONVERTER_SETUP_MESSAGE =
  "Required conversion dependency is unavailable on the server.";

function sanitizeBaseName(filename: string): string {
  const base = path.parse(filename).name || "document";
  return base.replace(/[^\w.\- ]+/g, "_").trim() || "document";
}

async function convertPdfToXlsx(inputPath: string, outputDir: string): Promise<void> {
  const outputPath = path.join(outputDir, `${path.parse(inputPath).name}.xlsx`);
  await convertWithLibreOffice({
    inputPath,
    outputDir,
    expectedOutputPath: outputPath,
    attempts: [
      { convertTo: 'xlsx:"Calc MS Excel 2007 XML"', extraArgs: ["--infilter=calc_pdf_import"] },
      { convertTo: 'xlsx:"Calc MS Excel 2007 XML"' },
      { convertTo: "xlsx", extraArgs: ["--infilter=calc_pdf_import"] },
      { convertTo: "xlsx" },
    ],
    timeoutMs: LIBREOFFICE_CONVERT_TIMEOUT_MS,
    retriesPerCandidate: 2,
  });
}

async function buildFallbackWorkbook(pdfBuffer: Buffer): Promise<Buffer> {
  const XLSX = await import("xlsx");
  const pages = await extractPdfTextPages(pdfBuffer);
  const workbook = XLSX.utils.book_new();

  for (const page of pages) {
    const rows = (page.lines.length ? page.lines : [""]).map((line) => [line]);
    const sheet = XLSX.utils.aoa_to_sheet(rows);
    XLSX.utils.book_append_sheet(workbook, sheet, `Page ${page.pageNumber}`.slice(0, 31));
  }

  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

export async function POST(req: NextRequest) {
  const usageBlocked = await enforceUsageLimitForRequest(req);
  if (usageBlocked) return usageBlocked;

  const auth = await getUserFromSession(req);
  const queueTier = resolveToolAccessPlan({
    isAuthenticated: auth.ok,
    storedPlan: auth.ok ? auth.user.plan : "FREE",
  });

  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "unifypdf-pdf-xlsx-"));
  let requestFile: File | null = null;
  let cloudmersiveFailureCode: string | null = null;
  let adobeFailureCode: string | null = null;

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    requestFile = file instanceof File ? file : null;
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
    if (ext !== ".pdf") {
      return NextResponse.json({ error: "Only .pdf files are supported." }, { status: 400 });
    }

    const baseName = sanitizeBaseName(file.name);
    const inputPath = path.join(tempRoot, `${baseName}.pdf`);
    const outputPath = path.join(tempRoot, `${baseName}.xlsx`);
    const inputBuffer = Buffer.from(await file.arrayBuffer());
    const cacheKey = buildProcessingCacheKey("pdf-to-excel:v3", inputBuffer);
    const cachedXlsx = await readProcessingCache(cacheKey);
    if (cachedXlsx) {
      return new NextResponse(cachedXlsx as unknown as BodyInit, {
        status: 200,
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="${baseName}.xlsx"`,
          "Cache-Control": "no-store",
          "X-Processing-Cache": "hit",
          "X-Conversion-Provider": "cache",
        },
      });
    }

    await fs.writeFile(inputPath, inputBuffer);

    let buffer: Buffer | null = null;
    let provider: "cloudmersive" | "adobe" | "libreoffice" | "text-recovery" = "libreoffice";
    let fallbackMode = "none";
    try {
      await runWithProcessingQueue(queueTier, { priority: priorityRequested }, async () => {
        const providerOrder = getPdfExportProviderOrder(inputBuffer);

        for (const candidate of providerOrder) {
          if (candidate === "cloudmersive") {
            try {
              buffer = await convertPdfWithCloudmersive("xlsx", inputBuffer, `${baseName}.pdf`);
              provider = "cloudmersive";
              return;
            } catch (error) {
              if (error instanceof CloudmersiveError) {
                cloudmersiveFailureCode = error.code;
                fallbackMode = "cloudmersive-to-adobe";
                continue;
              }
              throw error;
            }
          }

          try {
            buffer = await exportPdfWithAdobe("xlsx", inputBuffer);
            provider = "adobe";
            fallbackMode = cloudmersiveFailureCode ? "cloudmersive-to-adobe" : "none";
            return;
          } catch (error) {
            if (error instanceof AdobePdfServicesError) {
              adobeFailureCode = error.code;
              fallbackMode = cloudmersiveFailureCode
                ? "cloudmersive-to-adobe-to-libreoffice"
                : "adobe-to-libreoffice";
              continue;
            }
            throw error;
          }
        }

        await convertPdfToXlsx(inputPath, tempRoot);
        provider = "libreoffice";
      });

      if (!buffer) {
        buffer = await fs.readFile(outputPath).catch(() => null);
      }
      if (!buffer) {
        throw new Error("NO_OUTPUT_FILE");
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Conversion failed.";
      if (detail === "QUEUE_FULL" || detail === "QUEUE_TIMEOUT") {
        throw error;
      }
      buffer = await buildFallbackWorkbook(inputBuffer);
      provider = "text-recovery";
      fallbackMode = "text-recovery";
    }

    if (!buffer) {
      throw new Error("NO_OUTPUT_FILE");
    }

    await writeProcessingCache(cacheKey, buffer);
    return new NextResponse(buffer as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${baseName}.xlsx"`,
        "Cache-Control": "no-store",
        "X-Processing-Cache": "miss",
        "X-Conversion-Provider": provider,
        "X-Conversion-Fallback": fallbackMode,
      },
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Conversion failed.";
    console.error("PDF to Excel conversion error:", detail);
    await logToolFailure({
      actorId: auth.ok ? auth.user.id : null,
      tool: "pdf-to-excel",
      route: "/api/convert/pdf-to-excel",
      errorMessage: detail,
      fileName: requestFile?.name || null,
      fileSize: requestFile?.size || null,
      metadata:
        cloudmersiveFailureCode || adobeFailureCode
          ? { cloudmersiveFailureCode, adobeFailureCode }
          : null,
      ipAddress:
        req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        req.headers.get("x-real-ip") ||
        null,
      userAgent: req.headers.get("user-agent"),
    });
    if (detail === "QUEUE_FULL" || detail === "QUEUE_TIMEOUT") {
      return queueBusyResponse();
    }
    if (
      detail === CONVERTER_SETUP_MESSAGE ||
      detail === LIBREOFFICE_SETUP_MESSAGE ||
      detail.includes("ENOENT")
    ) {
      return NextResponse.json(
        { error: "LibreOffice is not available on server. Please configure LIBREOFFICE_PATH." },
        { status: 500 }
      );
    }
    return NextResponse.json({ error: `Conversion failed. ${detail.slice(0, 220)}` }, { status: 500 });
  } finally {
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
}
