import { NextRequest, NextResponse } from "next/server";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { enforceUsageLimitForRequest } from "@/lib/usage/anonymous-limit";
import { getUserFromSession } from "@/lib/auth/session";
import { getPlanMaxUploadBytes, getPlanMaxUploadError } from "@/lib/server/upload-limits";
import { getEnvInt } from "@/lib/server/runtime-env";
import { resolveToolAccessPlan } from "@/lib/subscription/tool-access";
import { runWithProcessingQueue } from "@/lib/security/processing-queue";
import { queueBusyResponse } from "@/lib/security/queue-busy-response";
import { buildProcessingCacheKey, readProcessingCache, writeProcessingCache } from "@/lib/server/processing-cache";

export const runtime = "nodejs";

const PROCESS_TIMEOUT_MS = getEnvInt("PDF_TOOL_TIMEOUT_PDFA_MS", 120_000, 30_000, 600_000);
const CONVERTER_SETUP_MESSAGE =
  "Required conversion dependency is unavailable on the server.";

function sanitizeBaseName(filename: string): string {
  const base = path.parse(filename).name || "document";
  return base.replace(/[^\w.\- ]+/g, "_").trim() || "document";
}

async function getGhostscriptCandidates(): Promise<string[]> {
  const envPath = process.env.GHOSTSCRIPT_PATH?.trim();
  const candidates: string[] = [];
  if (envPath) candidates.push(envPath);

  if (process.platform === "win32") {
    candidates.push("gswin64c.exe", "gswin32c.exe", "gs");
    const gsRoot = "C:\\Program Files\\gs";
    try {
      const entries = await fs.readdir(gsRoot, { withFileTypes: true });
      const dirs = entries.filter((e) => e.isDirectory()).map((e) => e.name).sort().reverse();
      for (const dir of dirs) {
        const candidate = path.join(gsRoot, dir, "bin", "gswin64c.exe");
        if (existsSync(candidate)) {
          candidates.push(candidate);
          break;
        }
      }
    } catch {
      // Ignore detection errors.
    }
  } else {
    candidates.push("gs");
  }

  return candidates;
}

async function runCommand(cmd: string, args: string[]): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(cmd, args, {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });

    let stderr = "";
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error("Conversion timed out"));
    }, PROCESS_TIMEOUT_MS);

    child.stderr.on("data", (chunk: Buffer | string) => {
      stderr += chunk.toString();
    });

    child.on("error", (err) => {
      clearTimeout(timer);
      if ((err as NodeJS.ErrnoException).code === "ENOENT") {
        reject(new Error(CONVERTER_SETUP_MESSAGE));
        return;
      }
      reject(err);
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(stderr.trim() || `Converter exited with code ${code ?? "unknown"}`));
    });
  });
}

async function convertToPdfA(inputPath: string, outputPath: string): Promise<void> {
  const args = [
    "-sDEVICE=pdfwrite",
    "-dCompatibilityLevel=1.7",
    "-dPDFA=2",
    "-dBATCH",
    "-dNOPAUSE",
    "-dNOOUTERSAVE",
    "-dUseCIEColor",
    "-sColorConversionStrategy=UseDeviceIndependentColor",
    "-dPDFACompatibilityPolicy=1",
    `-sOutputFile=${outputPath}`,
    inputPath,
  ];

  const candidates = await getGhostscriptCandidates();
  let lastError: unknown = null;

  for (const candidate of candidates) {
    const isAbsolute = path.isAbsolute(candidate);
    if (isAbsolute && !existsSync(candidate)) continue;
    try {
      await runCommand(candidate, args);
      return;
    } catch (error) {
      lastError = error;
    }
  }

  throw new Error(lastError instanceof Error ? lastError.message : CONVERTER_SETUP_MESSAGE);
}

export async function POST(req: NextRequest) {
  const usageBlocked = await enforceUsageLimitForRequest(req);
  if (usageBlocked) return usageBlocked;
  const auth = await getUserFromSession(req);
  const queueTier = resolveToolAccessPlan({
    isAuthenticated: auth.ok,
    storedPlan: auth.ok ? auth.user.plan : "FREE",
  });

  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "unifypdf-pdfa-"));

  try {
    const formData = await req.formData();
    const file = formData.get("file");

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
      return NextResponse.json({ error: "Only PDF files are supported." }, { status: 400 });
    }

    const baseName = sanitizeBaseName(file.name);
    const inputPath = path.join(tempRoot, `${baseName}.pdf`);
    const outputPath = path.join(tempRoot, `${baseName}-pdf-a.pdf`);
    const inputBuffer = Buffer.from(await file.arrayBuffer());
    const cacheKey = buildProcessingCacheKey("pdf-to-pdfa:v2", inputBuffer);
    const cachedPdf = await readProcessingCache(cacheKey);
    if (cachedPdf) {
      return new NextResponse(cachedPdf as unknown as BodyInit, {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${baseName}-pdf-a.pdf"`,
          "Cache-Control": "no-store",
          "X-Processing-Cache": "hit",
        },
      });
    }
    await fs.writeFile(inputPath, inputBuffer);

    await runWithProcessingQueue(queueTier, undefined, async () => {
      await convertToPdfA(inputPath, outputPath);
    });

    const out = await fs.readFile(outputPath);
    await writeProcessingCache(cacheKey, out);
    return new NextResponse(out as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${baseName}-pdf-a.pdf"`,
        "Cache-Control": "no-store",
        "X-Processing-Cache": "miss",
      },
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Conversion failed.";
    console.error("PDF to PDF/A conversion error:", detail);
    if (detail === "QUEUE_FULL" || detail === "QUEUE_TIMEOUT") {
      return queueBusyResponse();
    }
    return NextResponse.json({ error: "Conversion failed. Please try again." }, { status: 500 });
  } finally {
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
}
