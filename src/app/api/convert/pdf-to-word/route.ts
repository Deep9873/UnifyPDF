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

function sanitizeBaseName(filename: string): string {
  const base = path.parse(filename).name || "document";
  return base.replace(/[^\w.\- ]+/g, "_").trim() || "document";
}

async function convertPdfToDocx(inputPath: string, outputDir: string): Promise<void> {
  const outputPath = path.join(outputDir, `${path.parse(inputPath).name}.docx`);
  await convertWithLibreOffice({
    inputPath,
    outputDir,
    expectedOutputPath: outputPath,
    attempts: [
      {
        convertTo: 'docx:"Office Open XML Text"',
        extraArgs: ["--infilter=writer_pdf_import"],
      },
      {
        convertTo: 'docx:"MS Word 2007 XML"',
        extraArgs: ["--infilter=writer_pdf_import"],
      },
      {
        convertTo: "docx",
        extraArgs: ["--infilter=writer_pdf_import"],
      },
      {
        convertTo: 'docx:"Office Open XML Text"',
      },
      {
        convertTo: "docx",
      },
    ],
    timeoutMs: LIBREOFFICE_CONVERT_TIMEOUT_MS,
    retriesPerCandidate: 2,
  });
}

export async function POST(req: NextRequest) {
  const usageBlocked = await enforceUsageLimitForRequest(req);
  if (usageBlocked) return usageBlocked;

  const auth = await getUserFromSession(req);
  const queueTier = resolveToolAccessPlan({
    isAuthenticated: auth.ok,
    storedPlan: auth.ok ? auth.user.plan : "FREE",
  });

  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "unifypdf-pdf-word-"));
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
    const outputPath = path.join(tempRoot, `${baseName}.docx`);
    const inputBuffer = Buffer.from(await file.arrayBuffer());
    const cacheKey = buildProcessingCacheKey("pdf-to-word:v6-size-based-provider-routing", inputBuffer);
    const cachedDocx = await readProcessingCache(cacheKey);
    if (cachedDocx) {
      return new NextResponse(cachedDocx as unknown as BodyInit, {
        status: 200,
        headers: {
          "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "Content-Disposition": `attachment; filename="${baseName}.docx"`,
          "Cache-Control": "no-store",
          "X-Processing-Cache": "hit",
          "X-Conversion-Provider": "cache",
        },
      });
    }

    await fs.writeFile(inputPath, inputBuffer);
    let docxBuffer: Buffer | null = null;
    let provider: "cloudmersive" | "adobe" | "libreoffice" = "libreoffice";
    let fallbackMode = "none";

    await runWithProcessingQueue(queueTier, { priority: priorityRequested }, async () => {
      const providerOrder = getPdfExportProviderOrder(inputBuffer);

      for (const candidate of providerOrder) {
        if (candidate === "cloudmersive") {
          try {
            docxBuffer = await convertPdfWithCloudmersive("docx", inputBuffer, `${baseName}.pdf`);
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
          docxBuffer = await exportPdfWithAdobe("docx", inputBuffer);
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

      await convertPdfToDocx(inputPath, tempRoot);
      docxBuffer = await fs.readFile(outputPath);
    });

    if (!docxBuffer) {
      throw new Error("NO_OUTPUT_FILE");
    }

    if (provider !== "libreoffice") {
      await writeProcessingCache(cacheKey, docxBuffer);
    }
    return new NextResponse(docxBuffer as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${baseName}.docx"`,
        "Cache-Control": "no-store",
        "X-Processing-Cache": "miss",
        "X-Conversion-Provider": provider,
        "X-Conversion-Fallback": fallbackMode,
      },
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Conversion failed.";
    console.error("PDF to Word conversion error:", detail);
    await logToolFailure({
      actorId: auth.ok ? auth.user.id : null,
      tool: "pdf-to-word",
      route: "/api/convert/pdf-to-word",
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
    if (detail === LIBREOFFICE_SETUP_MESSAGE || detail.includes("ENOENT")) {
      return NextResponse.json(
        { error: "LibreOffice is not available on server. Please configure LIBREOFFICE_PATH." },
        { status: 500 }
      );
    }
    if (detail === "NO_OUTPUT_FILE") {
      return NextResponse.json(
        {
          error:
            "Conversion failed. This PDF could not be turned into a layout-preserving Word file. Try a simpler PDF or export to PowerPoint/Excel first.",
        },
        { status: 500 }
      );
    }
    return NextResponse.json({ error: `Conversion failed. ${detail.slice(0, 220)}` }, { status: 500 });
  } finally {
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
}
