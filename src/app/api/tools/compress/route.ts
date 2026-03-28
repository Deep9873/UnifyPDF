import { NextRequest, NextResponse } from "next/server";
import { spawn } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { getUserFromSession } from "@/lib/auth/session";
import { runWithProcessingQueue } from "@/lib/security/processing-queue";
import { enforceUsageLimitForRequest } from "@/lib/usage/anonymous-limit";
import { getPlanMaxUploadBytes, getPlanMaxUploadError } from "@/lib/server/upload-limits";
import { queueBusyResponse } from "@/lib/security/queue-busy-response";
import { getEnvInt } from "@/lib/server/runtime-env";
import { resolveToolAccessPlan } from "@/lib/subscription/tool-access";

export const runtime = "nodejs";

const PROCESS_TIMEOUT_MS = getEnvInt("PDF_TOOL_TIMEOUT_COMPRESS_MS", 180_000, 30_000, 600_000);
const PDF_SIGNATURE = Buffer.from("%PDF-");

type CompressionLevel = "low" | "medium";
type TargetMode = "auto" | "manual";
type GhostscriptSettings = "prepress" | "default" | "printer" | "ebook" | "screen";

type CompressionProfile = {
  settings: GhostscriptSettings;
  downsample: boolean;
  dpi?: number;
  jpegQuality: number;
};

type CompressionCandidate = {
  buffer: Buffer;
  size: number;
  source: "original" | "optimized";
  profileIndex: number;
};

function sanitizeBaseName(filename: string): string {
  const base = path.parse(filename).name || "document";
  return base.replace(/[^\w.\- ]+/g, "_").trim() || "document";
}

function resolveGhostscriptCandidates(): string[] {
  const envPath = process.env.GHOSTSCRIPT_PATH?.trim();
  const candidates: string[] = [];

  if (envPath) {
    if (existsSync(envPath) && statSync(envPath).isDirectory()) {
      if (process.platform === "win32") {
        candidates.push(path.join(envPath, "gswin64c.exe"), path.join(envPath, "gswin32c.exe"));
      } else {
        candidates.push(path.join(envPath, "gs"));
      }
    } else {
      candidates.push(envPath);
    }
  }

  if (process.platform === "win32") {
    candidates.push("gswin64c.exe", "gswin32c.exe", "gs");
    const hardcoded = "C:\\Program Files\\gs\\gs10.06.0\\bin\\gswin64c.exe";
    if (existsSync(hardcoded)) candidates.push(hardcoded);
  } else {
    candidates.push("gs");
  }

  return [...new Set(candidates)];
}

async function runCommand(command: string, args: string[]): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
      shell: false,
    });

    let stderr = "";
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error("TIMEOUT"));
    }, PROCESS_TIMEOUT_MS);

    child.stderr.on("data", (chunk: Buffer | string) => {
      stderr += chunk.toString();
    });

    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(stderr.trim() || `PROCESS_EXIT_${code ?? "unknown"}`));
    });
  });
}

async function runGhostscript(args: string[]): Promise<void> {
  const candidates = resolveGhostscriptCandidates();
  let lastError: unknown = null;

  for (const candidate of candidates) {
    if (path.isAbsolute(candidate) && !existsSync(candidate)) continue;
    try {
      await runCommand(candidate, args);
      return;
    } catch (error) {
      lastError = error;
    }
  }

  throw new Error(lastError instanceof Error ? lastError.message : "GHOSTSCRIPT_UNAVAILABLE");
}

function buildProfiles(level: CompressionLevel): CompressionProfile[] {
  if (level === "medium") {
    return [
      { settings: "printer", downsample: true, dpi: 240, jpegQuality: 92 },
      { settings: "printer", downsample: true, dpi: 220, jpegQuality: 88 },
      { settings: "default", downsample: true, dpi: 200, jpegQuality: 84 },
      { settings: "default", downsample: true, dpi: 185, jpegQuality: 80 },
      { settings: "ebook", downsample: true, dpi: 170, jpegQuality: 76 },
      { settings: "ebook", downsample: true, dpi: 155, jpegQuality: 72 },
      { settings: "ebook", downsample: true, dpi: 140, jpegQuality: 68 },
      { settings: "screen", downsample: true, dpi: 128, jpegQuality: 64 },
      { settings: "screen", downsample: true, dpi: 118, jpegQuality: 60 },
      { settings: "screen", downsample: true, dpi: 108, jpegQuality: 56 },
      { settings: "screen", downsample: true, dpi: 98, jpegQuality: 52 },
      { settings: "screen", downsample: true, dpi: 90, jpegQuality: 48 },
      { settings: "screen", downsample: true, dpi: 84, jpegQuality: 44 },
      { settings: "screen", downsample: true, dpi: 78, jpegQuality: 40 },
      { settings: "screen", downsample: true, dpi: 72, jpegQuality: 36 },
    ];
  }

  return [
    { settings: "prepress", downsample: false, jpegQuality: 100 },
    { settings: "default", downsample: false, jpegQuality: 98 },
    { settings: "printer", downsample: false, jpegQuality: 96 },
    { settings: "printer", downsample: true, dpi: 360, jpegQuality: 95 },
    { settings: "printer", downsample: true, dpi: 330, jpegQuality: 94 },
    { settings: "printer", downsample: true, dpi: 300, jpegQuality: 92 },
    { settings: "default", downsample: true, dpi: 270, jpegQuality: 90 },
    { settings: "default", downsample: true, dpi: 250, jpegQuality: 88 },
    { settings: "default", downsample: true, dpi: 230, jpegQuality: 86 },
    { settings: "ebook", downsample: true, dpi: 210, jpegQuality: 84 },
    { settings: "ebook", downsample: true, dpi: 195, jpegQuality: 82 },
    { settings: "ebook", downsample: true, dpi: 180, jpegQuality: 80 },
    { settings: "ebook", downsample: true, dpi: 165, jpegQuality: 78 },
    { settings: "ebook", downsample: true, dpi: 150, jpegQuality: 76 },
  ];
}

function buildGhostscriptArgs(inputPath: string, outputPath: string, profile: CompressionProfile): string[] {
  const args: string[] = [
    "-sDEVICE=pdfwrite",
    "-dCompatibilityLevel=1.4",
    "-dNOPAUSE",
    "-dQUIET",
    "-dBATCH",
    "-dDetectDuplicateImages=true",
    "-dCompressFonts=true",
    "-dSubsetFonts=true",
    "-dFastWebView=true",
    `-dPDFSETTINGS=/${profile.settings}`,
    "-dColorImageDownsampleType=/Bicubic",
    "-dGrayImageDownsampleType=/Bicubic",
  ];

  if (profile.downsample) {
    const dpi = Math.max(72, Math.min(600, Math.round(profile.dpi || 160)));
    args.push(
      "-dDownsampleColorImages=true",
      "-dDownsampleGrayImages=true",
      "-dDownsampleMonoImages=true",
      `-dColorImageResolution=${dpi}`,
      `-dGrayImageResolution=${dpi}`,
      `-dMonoImageResolution=${Math.min(1200, dpi * 2)}`
    );
  } else {
    args.push("-dDownsampleColorImages=false", "-dDownsampleGrayImages=false", "-dDownsampleMonoImages=false");
  }

  const quality = Math.max(25, Math.min(100, Math.round(profile.jpegQuality)));
  args.push(
    "-dAutoFilterColorImages=false",
    "-dAutoFilterGrayImages=false",
    "-dColorImageFilter=/DCTEncode",
    "-dGrayImageFilter=/DCTEncode",
    "-dEncodeColorImages=true",
    "-dEncodeGrayImages=true",
    `-dJPEGQ=${quality}`,
    `-sOutputFile=${outputPath}`,
    inputPath
  );

  return args;
}

async function ensureValidPdf(inputPath: string): Promise<void> {
  const fd = await fs.open(inputPath, "r");
  try {
    const buf = Buffer.alloc(PDF_SIGNATURE.byteLength);
    await fd.read(buf, 0, buf.byteLength, 0);
    if (!buf.equals(PDF_SIGNATURE)) {
      throw new Error("INVALID_PDF");
    }
  } finally {
    await fd.close();
  }
}

function calculateTargetBytes(
  fileSize: number,
  targetSizeKbRaw: string,
  level: CompressionLevel,
  modeRaw: string
): {
  targetBytes: number;
  mode: TargetMode;
} {
  const mode = modeRaw === "manual" ? "manual" : "auto";
  const parsed = Number(targetSizeKbRaw);
  if (mode === "manual" && Number.isFinite(parsed) && parsed > 0) {
    return {
      targetBytes: Math.max(16 * 1024, Math.round(parsed * 1024)),
      mode: "manual",
    };
  }

  const keepRatio = level === "medium" ? 0.3 : 0.6;
  return {
    targetBytes: Math.max(16 * 1024, Math.round(fileSize * keepRatio)),
    mode: "auto",
  };
}

async function renderCandidates(
  inputPath: string,
  outputDir: string,
  level: CompressionLevel,
  targetBytes: number,
  mode: TargetMode
): Promise<CompressionCandidate[]> {
  const sourceBuffer = await fs.readFile(inputPath);
  const candidates: CompressionCandidate[] = [
    {
      buffer: sourceBuffer,
      size: sourceBuffer.byteLength,
      source: "original",
      profileIndex: -1,
    },
  ];

  const profiles =
    mode === "manual"
      ? [...buildProfiles("low"), ...buildProfiles("medium")]
      : buildProfiles(level);
  let belowTargetHits = 0;
  const belowTargetHitLimit = mode === "manual" ? 4 : 2;
  for (let i = 0; i < profiles.length; i += 1) {
    const outputPath = path.join(outputDir, `candidate-${i}.pdf`);
    try {
      await runGhostscript(buildGhostscriptArgs(inputPath, outputPath, profiles[i]));
      if (!existsSync(outputPath)) continue;
      const buffer = await fs.readFile(outputPath);
      if (buffer.byteLength <= 0) continue;

      candidates.push({
        buffer,
        size: buffer.byteLength,
        source: "optimized",
        profileIndex: i,
      });

      if (buffer.byteLength <= targetBytes) {
        belowTargetHits += 1;
        if (belowTargetHits >= belowTargetHitLimit) break;
      }
    } catch {
      // Skip failed profile and continue.
    }
  }

  return candidates;
}

function pickBestCandidate(
  candidates: CompressionCandidate[],
  targetBytes: number,
  mode: TargetMode,
  level: CompressionLevel
): CompressionCandidate {
  const sortedDesc = [...candidates].sort((a, b) => b.size - a.size);
  const belowOrEqual = sortedDesc.filter((c) => c.size <= targetBytes);
  const above = [...candidates].filter((c) => c.size > targetBytes).sort((a, b) => a.size - b.size);

  let picked: CompressionCandidate;
  if (mode === "manual") {
    picked = belowOrEqual[0] || above[0] || sortedDesc[0];
  } else {
    const floorRatio = level === "medium" ? 0.55 : 0.82;
    const ceilRatio = level === "medium" ? 1.35 : 1.25;
    const floor = Math.round(targetBytes * floorRatio);
    const ceiling = Math.round(targetBytes * ceilRatio);

    const band = candidates
      .filter((c) => c.size >= floor && c.size <= ceiling)
      .sort((a, b) => {
        const diff = Math.abs(a.size - targetBytes) - Math.abs(b.size - targetBytes);
        if (diff !== 0) return diff;
        return b.size - a.size;
      });

    picked =
      band[0] ||
      above[0] ||
      candidates
        .filter((c) => c.size >= floor)
        .sort((a, b) => {
          const diff = Math.abs(a.size - targetBytes) - Math.abs(b.size - targetBytes);
          if (diff !== 0) return diff;
          return b.size - a.size;
        })[0] ||
      belowOrEqual[0] ||
      sortedDesc[0];
  }

  const original = candidates.find((c) => c.source === "original");
  if (original && picked.size >= original.size * 0.99) {
    const meaningful = candidates
      .filter((c) => c.size < original.size * 0.99)
      .sort((a, b) => {
        const diff = Math.abs(a.size - targetBytes) - Math.abs(b.size - targetBytes);
        if (diff !== 0) return diff;
        return b.size - a.size;
      });
    if (meaningful.length > 0) {
      picked = meaningful[0];
    }
  }

  return picked;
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
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "unifypdf-compress-"));
    const formData = await req.formData();
    const file = formData.get("file");
    const targetSizeKbRaw = String(formData.get("targetSizeKb") || "");
    const levelRaw = String(formData.get("level") || "low").toLowerCase();
    const targetModeRaw = String(formData.get("targetMode") || "auto").toLowerCase();
    const priorityRaw = String(
      formData.get("priorityProcessing") || req.headers.get("x-priority-processing") || ""
    ).toLowerCase();
    const priorityRequested =
      queueTier === "PRO" &&
      (priorityRaw === "1" || priorityRaw === "true" || priorityRaw === "yes" || priorityRaw === "on");
    const level: CompressionLevel = levelRaw === "medium" ? "medium" : "low";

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

    const { targetBytes, mode } = calculateTargetBytes(file.size, targetSizeKbRaw, level, targetModeRaw);
    const baseName = sanitizeBaseName(file.name);
    const inputPath = path.join(tempRoot, `${baseName}.pdf`);
    await fs.writeFile(inputPath, Buffer.from(await file.arrayBuffer()));
    await ensureValidPdf(inputPath);

    const selected = await runWithProcessingQueue(
      queueTier,
      { priority: priorityRequested },
      async () => {
        const candidates = await renderCandidates(inputPath, tempRoot, level, targetBytes, mode);
        if (candidates.length === 0) throw new Error("NO_CANDIDATE");
        return pickBestCandidate(candidates, targetBytes, mode, level);
      }
    );

    const reachedTarget = selected.size <= targetBytes;
    return new NextResponse(selected.buffer as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${baseName}-compressed.pdf"`,
        "Cache-Control": "no-store",
        "X-Compression-Target": String(targetBytes),
        "X-Compression-Result": String(selected.size),
        "X-Compression-Reached": reachedTarget ? "true" : "false",
        "X-Processing-Tier": queueTier,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Compression failed.";
    if (message === "QUEUE_FULL" || message === "QUEUE_TIMEOUT") {
      return queueBusyResponse();
    }
    if (message === "GHOSTSCRIPT_UNAVAILABLE" || message.includes("ENOENT")) {
      return NextResponse.json(
        { error: "Ghostscript is not available on server. Please configure GHOSTSCRIPT_PATH." },
        { status: 500 }
      );
    }
    if (message === "INVALID_PDF") {
      return NextResponse.json({ error: "Invalid PDF file." }, { status: 400 });
    }
    if (message === "NO_CANDIDATE") {
      return NextResponse.json({ error: "Unable to compress this file." }, { status: 500 });
    }
    console.error("Compression error:", message);
    return NextResponse.json(
      { error: "Compression failed. Please try another file or settings." },
      { status: 500 }
    );
  } finally {
    if (tempRoot) {
      await fs.rm(tempRoot, { recursive: true, force: true });
    }
  }
}
