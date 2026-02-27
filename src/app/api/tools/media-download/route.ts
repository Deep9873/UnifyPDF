import { NextRequest, NextResponse } from "next/server";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { getUserFromSession } from "@/lib/auth/session";
import { runWithProcessingQueue } from "@/lib/security/processing-queue";
import { queueBusyResponse } from "@/lib/security/queue-busy-response";
import { enforceUsageLimitForRequest } from "@/lib/usage/anonymous-limit";
import { getEnvInt } from "@/lib/server/runtime-env";

export const runtime = "nodejs";

const PROCESS_TIMEOUT_MS = getEnvInt("PDF_TOOL_TIMEOUT_MEDIA_MS", 300_000, 60_000, 900_000);

type Quality = "source" | "1080" | "720" | "480" | "360" | "240";
type Source = "youtube" | "instagram";
type AudioFormat = "mp3" | "m4a";
type ExportType = "mp4" | "webm" | "mkv";
type CommandCandidate = { command: string; prefixArgs?: string[] };

const VIDEO_CONTENT_TYPES: Record<string, string> = {
  ".mp4": "video/mp4",
  ".mkv": "video/x-matroska",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".m4v": "video/x-m4v",
};

const AUDIO_CONTENT_TYPES: Record<string, string> = {
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".opus": "audio/ogg",
};

function sanitizeBaseName(value: string): string {
  const cleaned = value.replace(/[^\w.\- ]+/g, "_").trim();
  return cleaned || "media";
}

function ensureSupportedUrl(raw: string, source: Source): URL {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error("INVALID_URL");
  }

  if (!/^https?:$/i.test(parsed.protocol)) {
    throw new Error("INVALID_URL");
  }

  const host = parsed.hostname.toLowerCase();
  const pathname = parsed.pathname.toLowerCase();

  if (source === "youtube") {
    const isYouTubeHost =
      host === "youtube.com" ||
      host === "www.youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtu.be";
    const isYouTubePath =
      pathname.startsWith("/watch") ||
      pathname.startsWith("/shorts/") ||
      pathname.startsWith("/live/") ||
      host === "youtu.be";

    if (!isYouTubeHost || !isYouTubePath) {
      throw new Error("UNSUPPORTED_URL");
    }
    return parsed;
  }

  const isInstagramHost =
    host === "instagram.com" || host === "www.instagram.com" || host === "m.instagram.com";
  const isReelPath = pathname.startsWith("/reel/") || pathname.startsWith("/reels/") || pathname.startsWith("/p/");
  if (!isInstagramHost || !isReelPath) {
    throw new Error("UNSUPPORTED_URL");
  }

  return parsed;
}

function getYtDlpCandidates(): CommandCandidate[] {
  const envPath = process.env.YT_DLP_PATH?.trim();
  const candidates: CommandCandidate[] = [];

  if (envPath) {
    if (existsSync(envPath) && !path.extname(envPath)) {
      const exe = process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp";
      candidates.push({ command: path.join(envPath, exe) });
    } else {
      candidates.push({ command: envPath });
    }
  }

  if (process.platform === "win32") {
    const appDataScripts = process.env.APPDATA
      ? path.join(process.env.APPDATA, "Python", "Python310", "Scripts", "yt-dlp.exe")
      : "";
    if (appDataScripts) candidates.push({ command: appDataScripts });
    candidates.push({ command: "yt-dlp.exe" }, { command: "yt-dlp" });
    candidates.push({ command: "python", prefixArgs: ["-m", "yt_dlp"] });
    candidates.push({ command: "py", prefixArgs: ["-m", "yt_dlp"] });
  } else {
    candidates.push(
      { command: "yt-dlp" },
      { command: "python3", prefixArgs: ["-m", "yt_dlp"] },
      { command: "python", prefixArgs: ["-m", "yt_dlp"] }
    );
  }

  const dedup = new Map<string, CommandCandidate>();
  for (const item of candidates) {
    const key = `${item.command}::${(item.prefixArgs || []).join(" ")}`;
    if (!dedup.has(key)) dedup.set(key, item);
  }
  return [...dedup.values()];
}

function resolveFfmpegLocation(): string | null {
  const envPath = process.env.FFMPEG_PATH?.trim();
  if (!envPath) return null;
  if (!existsSync(envPath)) return null;

  if (path.extname(envPath)) return envPath;
  if (process.platform === "win32") {
    const bin = path.join(envPath, "ffmpeg.exe");
    return existsSync(bin) ? bin : envPath;
  }
  const bin = path.join(envPath, "ffmpeg");
  return existsSync(bin) ? bin : envPath;
}

async function runCommandWithCandidates(candidates: CommandCandidate[], args: string[]): Promise<void> {
  let lastError: unknown = null;

  for (const candidate of candidates) {
    const isAbsolute = path.isAbsolute(candidate.command);
    if (isAbsolute && !existsSync(candidate.command)) continue;
    const fullArgs = [...(candidate.prefixArgs || []), ...args];

    try {
      await new Promise<void>((resolve, reject) => {
        const child = spawn(candidate.command, fullArgs, {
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
      return;
    } catch (error) {
      lastError = error;
    }
  }

  const message =
    lastError instanceof Error ? lastError.message : "YT_DLP_UNAVAILABLE";
  throw new Error(message);
}

function getQualityLimit(quality: Quality): string {
  if (quality === "source") return "";
  return quality;
}

function getYoutubeFormatSelector(quality: Quality, ffmpegAvailable: boolean, exportType: ExportType): string {
  const limit = getQualityLimit(quality);
  if (!ffmpegAvailable) {
    if (!limit) return "best[ext=mp4]/best";
    return `best[height<=${limit}][ext=mp4]/best[height<=${limit}]/best`;
  }

  if (!limit) {
    return exportType === "webm"
      ? "bv*[ext=webm]+ba[ext=webm]/bv*+ba/best"
      : "bv*+ba/best";
  }

  if (exportType === "webm") {
    return `bv*[height<=${limit}][ext=webm]+ba[ext=webm]/bv*[height<=${limit}]+ba/best[height<=${limit}]`;
  }
  return `bv*[height<=${limit}]+ba/best[height<=${limit}]`;
}

function getInstagramFormatSelector(quality: Quality): string {
  const limit = getQualityLimit(quality);
  if (!limit) return "best[ext=mp4]/best";
  return `best[ext=mp4][height<=${limit}]/best[height<=${limit}]/best`;
}

function getVideoFormatSelector(source: Source, quality: Quality, ffmpegAvailable: boolean, exportType: ExportType): string {
  if (source === "instagram") {
    return getInstagramFormatSelector(quality);
  }

  switch (quality) {
    case "1080":
    case "720":
    case "480":
    case "360":
    case "240":
    case "source":
    default:
      return getYoutubeFormatSelector(quality, ffmpegAvailable, exportType);
  }
}

async function pickOutputFile(tempRoot: string, audioOnly: boolean): Promise<string> {
  const entries = await fs.readdir(tempRoot, { withFileTypes: true });
  const allowed = audioOnly ? Object.keys(AUDIO_CONTENT_TYPES) : Object.keys(VIDEO_CONTENT_TYPES);
  const files = await Promise.all(
    entries
      .filter((e) => e.isFile())
      .map(async (e) => {
        const full = path.join(tempRoot, e.name);
        const stat = await fs.stat(full);
        return { full, name: e.name, stat };
      })
  );

  const candidates = files
    .filter((f) => allowed.includes(path.extname(f.name).toLowerCase()) && f.stat.size > 0)
    .sort((a, b) => b.stat.mtimeMs - a.stat.mtimeMs);

  if (!candidates[0]) {
    throw new Error("OUTPUT_NOT_FOUND");
  }
  return candidates[0].full;
}

export async function POST(req: NextRequest) {
  const usageBlocked = await enforceUsageLimitForRequest(req);
  if (usageBlocked) return usageBlocked;

  const auth = await getUserFromSession(req);
  const queueTier = auth.ok && auth.user.plan === "PRO" ? "PRO" : "FREE";

  let tempRoot = "";
  try {
    const formData = await req.formData();
    const urlRaw = String(formData.get("url") || "").trim();
    const sourceRaw = String(formData.get("source") || "youtube").toLowerCase();
    const qualityRaw = String(formData.get("quality") || "1080").toLowerCase();
    const audioOnlyRaw = String(formData.get("audioOnly") || "0").toLowerCase();
    const audioFormatRaw = String(formData.get("audioFormat") || "mp3").toLowerCase();
    const exportTypeRaw = String(formData.get("exportType") || "mp4").toLowerCase();
    const priorityRaw = String(
      formData.get("priorityProcessing") || req.headers.get("x-priority-processing") || ""
    ).toLowerCase();

    const source: Source = sourceRaw === "instagram" ? "instagram" : "youtube";
    const quality: Quality = ["source", "1080", "720", "480", "360", "240"].includes(qualityRaw)
      ? (qualityRaw as Quality)
      : "1080";
    const audioOnly =
      audioOnlyRaw === "1" || audioOnlyRaw === "true" || audioOnlyRaw === "yes" || audioOnlyRaw === "on";
    const audioFormat: AudioFormat = audioFormatRaw === "m4a" ? "m4a" : "mp3";
    const exportType: ExportType = exportTypeRaw === "webm" || exportTypeRaw === "mkv" ? (exportTypeRaw as ExportType) : "mp4";
    const priorityRequested =
      queueTier === "PRO" &&
      (priorityRaw === "1" || priorityRaw === "true" || priorityRaw === "yes" || priorityRaw === "on");

    if (!urlRaw || urlRaw.length > 2000) {
      return NextResponse.json({ error: "Provide a valid media URL." }, { status: 400 });
    }

    const parsedUrl = ensureSupportedUrl(urlRaw, source);
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "unifypdf-media-"));
    const outputTemplate = path.join(tempRoot, "media-download.%(ext)s");
    const ffmpegLocation = resolveFfmpegLocation();
    const ffmpegAvailable = Boolean(ffmpegLocation);

    const args: string[] = [
      "--no-playlist",
      "--no-warnings",
      "--restrict-filenames",
      "-o",
      outputTemplate,
    ];

    if (ffmpegLocation) {
      args.push("--ffmpeg-location", ffmpegLocation);
    }

    if (audioOnly) {
      args.push("-f", "bestaudio/best", "-x", "--audio-format", audioFormat);
      if (audioFormat === "mp3") {
        args.push("--audio-quality", "0");
      }
    } else {
      if (!ffmpegAvailable && exportType !== "mp4") {
        return NextResponse.json(
          { error: "Selected export type requires ffmpeg. Use MP4 or configure FFMPEG_PATH." },
          { status: 400 }
        );
      }
      args.push("-f", getVideoFormatSelector(source, quality, ffmpegAvailable, exportType));
      if (ffmpegAvailable) {
        args.push("--merge-output-format", exportType);
      }
    }

    args.push(parsedUrl.toString());

    await runWithProcessingQueue(queueTier, { priority: priorityRequested }, async () => {
      await runCommandWithCandidates(getYtDlpCandidates(), args);
    });

    const outputPath = await pickOutputFile(tempRoot, audioOnly);
    const ext = path.extname(outputPath).toLowerCase();
    const contentType = audioOnly
      ? AUDIO_CONTENT_TYPES[ext] || "application/octet-stream"
      : VIDEO_CONTENT_TYPES[ext] || "application/octet-stream";
    const buffer = await fs.readFile(outputPath);

    const safeBase = sanitizeBaseName(
      parsedUrl.pathname.split("/").filter(Boolean).pop() || source
    );
    const filename = `${safeBase}${ext || (audioOnly ? ".mp3" : ".mp4")}`;

    return new NextResponse(buffer as unknown as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
        "X-Processing-Tier": queueTier,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Download failed.";
    if (message === "INVALID_URL" || message === "UNSUPPORTED_URL") {
      return NextResponse.json(
        { error: "Only valid YouTube/Shorts or Instagram Reels URLs are supported." },
        { status: 400 }
      );
    }
    if (message === "TIMEOUT" || message === "QUEUE_TIMEOUT") {
      if (message === "QUEUE_TIMEOUT") return queueBusyResponse();
      return NextResponse.json(
        { error: "Processing timed out. Please retry." },
        { status: 504 }
      );
    }
    if (message === "QUEUE_FULL") {
      return queueBusyResponse();
    }
    if (message.includes("ENOENT") || message.includes("YT_DLP_UNAVAILABLE")) {
      return NextResponse.json(
        { error: "yt-dlp is not available on server. Configure YT_DLP_PATH." },
        { status: 500 }
      );
    }
    if (message.toLowerCase().includes("ffmpeg") && message.toLowerCase().includes("not found")) {
      return NextResponse.json(
        { error: "ffmpeg is not available on server. Configure FFMPEG_PATH for HD merge/audio extraction." },
        { status: 500 }
      );
    }
    if (message === "OUTPUT_NOT_FOUND") {
      return NextResponse.json(
        { error: "Unable to generate downloadable output for this URL." },
        { status: 422 }
      );
    }

    console.error("Media download error:", message);
    return NextResponse.json(
      { error: "Download failed. URL may be private, restricted, or unavailable." },
      { status: 500 }
    );
  } finally {
    if (tempRoot) {
      await fs.rm(tempRoot, { recursive: true, force: true });
    }
  }
}
