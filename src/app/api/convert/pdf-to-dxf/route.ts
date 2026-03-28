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

const PROCESS_TIMEOUT_MS = getEnvInt("PDF_TOOL_TIMEOUT_CAD_MS", 180_000, 30_000, 600_000);

const GHOSTSCRIPT_SETUP_MESSAGE =
  "Required conversion dependency is unavailable on the server.";
const PSTOEDIT_SETUP_MESSAGE =
  "Required conversion dependency is unavailable on the server.";

type Unit = "pt" | "in" | "mm" | "cm" | "m";

function sanitizeBaseName(filename: string): string {
  const base = path.parse(filename).name || "document";
  return base.replace(/[^\w.\- ]+/g, "_").trim() || "document";
}

function getGhostscriptCandidates(): string[] {
  const envPath = process.env.GHOSTSCRIPT_PATH?.trim();
  const candidates: string[] = [];

  if (envPath) candidates.push(envPath);

  if (process.platform === "win32") {
    candidates.push(
      "gswin64c.exe",
      "gswin32c.exe",
      "gs",
      "C:\\Program Files\\gs\\gs10.06.0\\bin\\gswin64c.exe"
    );
  } else {
    candidates.push("gs");
  }

  return candidates;
}

function getPstoeditCandidates(): string[] {
  const envPath = process.env.PSTOEDIT_PATH?.trim();
  const candidates: string[] = [];

  if (envPath) candidates.push(envPath);

  if (process.platform === "win32") {
    candidates.push(
      "pstoedit.exe",
      "pstoedit",
      "C:\\Program Files\\pstoedit\\pstoedit.exe",
      "C:\\Program Files (x86)\\pstoedit\\pstoedit.exe"
    );
  } else {
    candidates.push("pstoedit");
  }

  return candidates;
}

async function runCommand(command: string, args: string[], setupMessage: string): Promise<{ stdout: string; stderr: string }> {
  return await new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
      shell: false,
    });

    let stdout = "";
    let stderr = "";

    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error("Conversion timed out"));
    }, PROCESS_TIMEOUT_MS);

    child.stdout.on("data", (chunk: Buffer | string) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk: Buffer | string) => {
      stderr += chunk.toString();
    });

    child.on("error", (err) => {
      clearTimeout(timer);
      if ((err as NodeJS.ErrnoException).code === "ENOENT") {
        reject(new Error(setupMessage));
        return;
      }
      reject(err);
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) {
        resolve({ stdout, stderr });
        return;
      }
      reject(new Error(stderr.trim() || stdout.trim() || `Command exited with code ${code ?? "unknown"}`));
    });
  });
}

async function runWithCandidates(
  candidates: string[],
  args: string[],
  setupMessage: string
): Promise<{ stdout: string; stderr: string }> {
  let lastError: unknown = null;

  for (const candidate of candidates) {
    const isAbsolute = path.isAbsolute(candidate);
    if (isAbsolute && !existsSync(candidate)) continue;

    try {
      return await runCommand(candidate, args, setupMessage);
    } catch (error) {
      lastError = error;
    }
  }

  throw new Error(lastError instanceof Error ? lastError.message : setupMessage);
}

async function validatePdfHeader(inputPath: string): Promise<void> {
  const fh = await fs.open(inputPath, "r");
  try {
    const buffer = Buffer.alloc(5);
    await fh.read(buffer, 0, 5, 0);
    if (buffer.toString("ascii") !== "%PDF-") {
      throw new Error("Invalid PDF file.");
    }
  } finally {
    await fh.close();
  }
}

async function validatePdfWithGhostscript(inputPath: string): Promise<void> {
  const args = [
    "-q",
    "-dNOPAUSE",
    "-dBATCH",
    "-sDEVICE=nullpage",
    inputPath,
  ];
  await runWithCandidates(getGhostscriptCandidates(), args, GHOSTSCRIPT_SETUP_MESSAGE);
}

function unitToScale(unit: Unit): number {
  // PDF user-space unit is point (1/72 inch).
  switch (unit) {
    case "in":
      return 1 / 72;
    case "mm":
      return 25.4 / 72;
    case "cm":
      return 2.54 / 72;
    case "m":
      return 0.0254 / 72;
    case "pt":
    default:
      return 1;
  }
}

function analyzeDxf(content: string): { entitiesInSection: number; drawableEntities: number } {
  const lines = content.split(/\r?\n/);
  const drawableTypes = new Set([
    "LINE",
    "POLYLINE",
    "LWPOLYLINE",
    "VERTEX",
    "SPLINE",
    "ARC",
    "CIRCLE",
    "ELLIPSE",
    "HATCH",
    "POINT",
    "TEXT",
    "MTEXT",
    "INSERT",
    "SOLID",
    "3DFACE",
    "TRACE",
    "DIMENSION",
    "LEADER",
    "MLINE",
    "XLINE",
    "RAY",
    "IMAGE",
  ]);

  let inEntitiesSection = false;
  let entitiesInSection = 0;
  let drawableEntities = 0;

  for (let i = 0; i < lines.length - 1; i += 1) {
    const code = lines[i].trim();
    const value = lines[i + 1].trim();

    if (code !== "0") continue;
    const upper = value.toUpperCase();

    if (upper === "SECTION") {
      const nextCode = lines[i + 2]?.trim();
      const nextValue = lines[i + 3]?.trim().toUpperCase();
      if (nextCode === "2") {
        inEntitiesSection = nextValue === "ENTITIES";
      }
      continue;
    }

    if (upper === "ENDSEC") {
      inEntitiesSection = false;
      continue;
    }

    if (!inEntitiesSection) continue;
    if (!upper || upper === "EOF") continue;

    entitiesInSection += 1;
    if (drawableTypes.has(upper)) {
      drawableEntities += 1;
    }
  }

  return { entitiesInSection, drawableEntities };
}

async function convertToDxf(
  sourcePath: string,
  outputPath: string,
  unit: Unit,
  scale: number,
  extraArgs: string[] = []
): Promise<void> {
  const unitScale = unitToScale(unit);
  const finalScale = unitScale * scale;

  const args = [
    "-f",
    "dxf",
    ...extraArgs,
    "-xscale",
    String(finalScale),
    "-yscale",
    String(finalScale),
    sourcePath,
    outputPath,
  ];

  await runWithCandidates(getPstoeditCandidates(), args, PSTOEDIT_SETUP_MESSAGE);
}

async function convertPdfToPs(inputPath: string, outputPath: string): Promise<void> {
  const args = [
    "-q",
    "-dNOPAUSE",
    "-dBATCH",
    "-sDEVICE=ps2write",
    `-sOutputFile=${outputPath}`,
    inputPath,
  ];
  await runWithCandidates(getGhostscriptCandidates(), args, GHOSTSCRIPT_SETUP_MESSAGE);
}

export async function POST(req: NextRequest) {
  const usageBlocked = await enforceUsageLimitForRequest(req);
  if (usageBlocked) return usageBlocked;
  const auth = await getUserFromSession(req);
  const queueTier = resolveToolAccessPlan({
    isAuthenticated: auth.ok,
    storedPlan: auth.ok ? auth.user.plan : "FREE",
  });

  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "unifypdf-pdf-dxf-"));

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const unitRaw = String(formData.get("unit") || "mm").toLowerCase();
    const scaleRaw = Number(formData.get("scale") || "1");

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

    const allowedUnits: Unit[] = ["pt", "in", "mm", "cm", "m"];
    const unit = allowedUnits.includes(unitRaw as Unit) ? (unitRaw as Unit) : "mm";

    if (!Number.isFinite(scaleRaw) || scaleRaw <= 0 || scaleRaw > 1000) {
      return NextResponse.json(
        { error: "Invalid scale. Provide a number > 0 and <= 1000." },
        { status: 400 }
      );
    }

    const baseName = sanitizeBaseName(file.name);
    const inputPath = path.join(tempRoot, `${baseName}.pdf`);
    const outputPath = path.join(tempRoot, `${baseName}.dxf`);
    const inputBuffer = Buffer.from(await file.arrayBuffer());
    const cacheKey = buildProcessingCacheKey("pdf-to-dxf:v2", inputBuffer, unit, scaleRaw);
    const cachedDxf = await readProcessingCache(cacheKey);
    if (cachedDxf) {
      return new NextResponse(cachedDxf as unknown as BodyInit, {
        status: 200,
        headers: {
          "Content-Type": "application/dxf",
          "Content-Disposition": `attachment; filename="${baseName}.dxf"`,
          "Cache-Control": "no-store",
          "X-DXF-Unit": unit,
          "X-DXF-Scale": String(scaleRaw),
          "X-Processing-Cache": "hit",
        },
      });
    }

    await fs.writeFile(inputPath, inputBuffer);

    await validatePdfHeader(inputPath);
    await validatePdfWithGhostscript(inputPath);

    const psPath = path.join(tempRoot, `${baseName}.ps`);
    const attempts: Array<{ source: string; extraArgs?: string[] }> = [
      { source: inputPath },
      { source: inputPath, extraArgs: ["-dt"] },
      { source: psPath },
      { source: psPath, extraArgs: ["-dt"] },
    ];

    let finalDxfContent = "";
    let finalAnalysis: { entitiesInSection: number; drawableEntities: number } | null = null;

    await runWithProcessingQueue(queueTier, undefined, async () => {
      for (const attempt of attempts) {
        if (attempt.source === psPath && !existsSync(psPath)) {
          await convertPdfToPs(inputPath, psPath);
        }

        await convertToDxf(attempt.source, outputPath, unit, scaleRaw, attempt.extraArgs || []);
        const outputStat = await fs.stat(outputPath).catch(() => null);
        if (!outputStat || outputStat.size <= 0) {
          continue;
        }

        const dxfContent = await fs.readFile(outputPath, "utf8");
        const analysis = analyzeDxf(dxfContent);
        finalDxfContent = dxfContent;
        finalAnalysis = analysis;

        if (analysis.drawableEntities > 0) {
          break;
        }
      }
    });

    if (!finalDxfContent || !finalAnalysis) {
      return NextResponse.json({ error: "DXF output was not generated." }, { status: 500 });
    }

    const analysis = finalAnalysis as { entitiesInSection: number; drawableEntities: number };
    if (analysis.drawableEntities < 1) {
      return NextResponse.json(
        {
          error:
            "Converted DXF contains no drawable entities. Source PDF may be scanned/raster or unsupported for CAD extraction.",
        },
        { status: 422 }
      );
    }

    const dxfBuffer = Buffer.from(finalDxfContent, "utf8");
    await writeProcessingCache(cacheKey, dxfBuffer);
    return new NextResponse(dxfBuffer as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "application/dxf",
        "Content-Disposition": `attachment; filename="${baseName}.dxf"`,
        "Cache-Control": "no-store",
        "X-DXF-Unit": unit,
        "X-DXF-Scale": String(scaleRaw),
        "X-DXF-Entities": String(analysis.entitiesInSection),
        "X-DXF-Drawable-Entities": String(analysis.drawableEntities),
        "X-Processing-Cache": "miss",
      },
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "PDF to DXF conversion failed.";
    console.error("PDF to DXF conversion error:", detail);
    if (detail === "QUEUE_FULL" || detail === "QUEUE_TIMEOUT") {
      return queueBusyResponse();
    }
    return NextResponse.json({ error: "Conversion failed. Please try again." }, { status: 500 });
  } finally {
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
}
