import { NextRequest, NextResponse } from "next/server";
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import fs from "node:fs/promises";
import https from "node:https";
import os from "node:os";
import path from "node:path";
import JSZip from "jszip";
import { getUserFromSession } from "@/lib/auth/session";
import { runWithProcessingQueue } from "@/lib/security/processing-queue";
import { queueBusyResponse } from "@/lib/security/queue-busy-response";
import { enforceUsageLimitForRequest } from "@/lib/usage/anonymous-limit";
import { getEnvInt } from "@/lib/server/runtime-env";
import { resolveToolAccessPlan } from "@/lib/subscription/tool-access";
import { logToolFailure } from "@/lib/server/tool-failure-log";

export const runtime = "nodejs";

const PROCESS_TIMEOUT_MS = getEnvInt("PDF_TOOL_TIMEOUT_MEDIA_MS", 300_000, 60_000, 900_000);

type Quality = "source" | "1080" | "720" | "480" | "360" | "240";
type Source = "youtube" | "instagram";
type AudioFormat = "mp3" | "m4a";
type ExportType = "mp4" | "webm" | "mkv";
type DownloadMode = "video" | "instagram_post";
type CommandCandidate = { command: string; prefixArgs?: string[] };
type InstagramFallbackResult = {
  buffer: Buffer;
  ext: string;
  contentType: string;
};
type InstagramOEmbedResponse = {
  thumbnail_url?: string;
};
type InstagramInstaloaderResult = {
  typename?: string;
  items: Array<{
    index: number;
    url: string;
    is_video: boolean;
  }>;
};
type InstagramRemoteMediaItem = {
  name: string;
  buffer: Buffer;
  ext: string;
  contentType: string;
};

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

const IMAGE_CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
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
  const isInstagramMediaPath =
    pathname.startsWith("/reel/") ||
    pathname.startsWith("/reels/") ||
    pathname.startsWith("/p/");
  if (!isInstagramHost || !isInstagramMediaPath) {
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
      { command: "/usr/local/bin/yt-dlp" },
      { command: "/usr/bin/yt-dlp" },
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

function getPythonCandidates(): CommandCandidate[] {
  const envPath = process.env.PYTHON_PATH?.trim();
  const candidates: CommandCandidate[] = [];

  if (envPath) {
    candidates.push({ command: envPath });
  }

  if (process.platform === "win32") {
    candidates.push({ command: "py" }, { command: "python" });
  } else {
    candidates.push({ command: "python3" }, { command: "python" });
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
  const candidates: string[] = [];

  if (envPath) {
    if (existsSync(envPath)) {
      if (path.extname(envPath)) return envPath;
      candidates.push(envPath);
    }
  }

  if (process.platform === "win32") {
    const userProfile = process.env.USERPROFILE || "";
    const localAppData = process.env.LOCALAPPDATA || "";
    if (localAppData) {
      candidates.push(
        path.join(localAppData, "Microsoft", "WinGet", "Links"),
        path.join(localAppData, "Microsoft", "WinGet", "Packages", "Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe", "ffmpeg-8.1-full_build", "bin")
      );
    }
    if (userProfile) {
      candidates.push(
        path.join(userProfile, "AppData", "Local", "Microsoft", "WinGet", "Links")
      );
    }

    for (const candidate of candidates) {
      const exe = path.join(candidate, "ffmpeg.exe");
      if (existsSync(exe)) return exe;
    }

    try {
      const where = spawnSync("where.exe", ["ffmpeg"], {
        encoding: "utf8",
        windowsHide: true,
      });
      const match = where.stdout
        .split(/\r?\n/)
        .map((line) => line.trim())
        .find((line) => line && existsSync(line));
      if (match) return match;
    } catch {
      // Ignore lookup failure and fall through.
    }
    return null;
  }

  for (const candidate of candidates) {
    const bin = path.join(candidate, "ffmpeg");
    if (existsSync(bin)) return bin;
  }
  try {
    const which = spawnSync("which", ["ffmpeg"], {
      encoding: "utf8",
      windowsHide: true,
    });
    const match = which.stdout
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line && existsSync(line));
    return match || null;
  } catch {
    return null;
  }
}

async function runCommandWithCandidates(
  candidates: CommandCandidate[],
  args: string[]
): Promise<{ stdout: string; stderr: string }> {
  let lastError: unknown = null;

  for (const candidate of candidates) {
    const isAbsolute = path.isAbsolute(candidate.command);
    if (isAbsolute && !existsSync(candidate.command)) continue;
    const fullArgs = [...(candidate.prefixArgs || []), ...args];

    try {
      return await new Promise<{ stdout: string; stderr: string }>((resolve, reject) => {
        const child = spawn(candidate.command, fullArgs, {
          stdio: ["ignore", "pipe", "pipe"],
          windowsHide: true,
          shell: false,
        });

        let stdout = "";
        let stderr = "";
        const timer = setTimeout(() => {
          child.kill("SIGKILL");
          reject(new Error("TIMEOUT"));
        }, PROCESS_TIMEOUT_MS);

        child.stdout.on("data", (chunk: Buffer | string) => {
          stdout += chunk.toString();
        });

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
            resolve({ stdout, stderr });
            return;
          }
          reject(new Error(stderr.trim() || stdout.trim() || `PROCESS_EXIT_${code ?? "unknown"}`));
        });
      });
    } catch (error) {
      lastError = error;
    }
  }

  const message = lastError instanceof Error ? lastError.message : "YT_DLP_UNAVAILABLE";
  throw new Error(message);
}

function getQualityLimit(quality: Quality): string {
  if (quality === "source") return "";
  return quality;
}

function getYoutubeFormatSelector(
  quality: Quality,
  ffmpegAvailable: boolean,
  exportType: ExportType
): string {
  const limit = getQualityLimit(quality);
  if (!ffmpegAvailable) {
    if (!limit) return "best[ext=mp4]/best";
    return `best[height<=${limit}][ext=mp4]/best[height<=${limit}]/best`;
  }

  if (!limit) {
    return exportType === "webm"
      ? "bestvideo[ext=webm]+bestaudio[ext=webm]/bestvideo+bestaudio/best"
      : "bestvideo+bestaudio/best";
  }

  if (exportType === "webm") {
    return `bestvideo[height<=${limit}][ext=webm]+bestaudio[ext=webm]/bestvideo[height<=${limit}]+bestaudio/best[height<=${limit}]`;
  }
  return `bestvideo[height<=${limit}]+bestaudio/best[height<=${limit}]`;
}

function getInstagramFormatSelector(quality: Quality): string {
  const limit = getQualityLimit(quality);
  if (!limit) return "best[ext=mp4]/best";
  return `best[ext=mp4][height<=${limit}]/best[height<=${limit}]/best`;
}

function getVideoFormatSelector(
  source: Source,
  quality: Quality,
  ffmpegAvailable: boolean,
  exportType: ExportType
): string {
  if (source === "instagram") {
    return getInstagramFormatSelector(quality);
  }

  return getYoutubeFormatSelector(quality, ffmpegAvailable, exportType);
}

function getMediaContentType(ext: string): string {
  return (
    IMAGE_CONTENT_TYPES[ext] ||
    VIDEO_CONTENT_TYPES[ext] ||
    AUDIO_CONTENT_TYPES[ext] ||
    "application/octet-stream"
  );
}

function htmlDecode(value: string) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function decodeJsonEscapedString(value: string): string {
  try {
    return JSON.parse(`"${value.replace(/"/g, '\\"')}"`);
  } catch {
    return value
      .replace(/\\u0026/g, "&")
      .replace(/\\u002F/gi, "/")
      .replace(/\\\//g, "/");
  }
}

function extractInstagramHtmlMediaUrls(html: string): Array<{ type: "video" | "image"; url: string }> {
  const matches = Array.from(
    html.matchAll(/"(video_url|display_url)":"([^"]+)"/g),
    (match) => ({
      type: (match[1] === "video_url" ? "video" : "image") as "video" | "image",
      url: decodeJsonEscapedString(match[2]),
    })
  );

  const directUrlMatches = Array.from(
    html.matchAll(/https:\\\/\\\/[^"'\\]+?\.(?:mp4|jpg|jpeg|png|webp)[^"'\\]*/gi),
    (match) => decodeJsonEscapedString(match[0])
  ).map((url) => ({
    type: /\.mp4(?:$|\?)/i.test(url) ? ("video" as const) : ("image" as const),
    url,
  }));

  return [...matches, ...directUrlMatches]
    .filter((entry) => entry.url.startsWith("http"))
    .filter((entry, index, list) => list.findIndex((candidate) => candidate.url === entry.url) === index);
}

function readMetaContent(html: string, property: string): string | null {
  const escaped = property.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(`<meta[^>]+property="${escaped}"[^>]+content="([^"]+)"`, "i"),
    new RegExp(`<meta[^>]+content="([^"]+)"[^>]+property="${escaped}"`, "i"),
    new RegExp(`<meta[^>]+name="${escaped}"[^>]+content="([^"]+)"`, "i"),
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) {
      return htmlDecode(match[1]);
    }
  }

  return null;
}

function extractJsonObjectAfterKey(html: string, key: string): string | null {
  const keyIndex = html.indexOf(`"${key}":`);
  if (keyIndex < 0) return null;

  const start = html.indexOf("{", keyIndex);
  if (start < 0) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = start; index < html.length; index += 1) {
    const char = html[index];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }

    if (char === '"') {
      inString = true;
      continue;
    }

    if (char === "{") {
      depth += 1;
      continue;
    }

    if (char === "}") {
      depth -= 1;
      if (depth === 0) {
        return html.slice(start, index + 1);
      }
    }
  }

  return null;
}

function extractJsonArrayAfterKey(html: string, key: string): string | null {
  const keyIndex = html.indexOf(`"${key}":`);
  if (keyIndex < 0) return null;

  const start = html.indexOf("[", keyIndex);
  if (start < 0) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = start; index < html.length; index += 1) {
    const char = html[index];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }

    if (char === '"') {
      inString = true;
      continue;
    }

    if (char === "[") {
      depth += 1;
      continue;
    }

    if (char === "]") {
      depth -= 1;
      if (depth === 0) {
        return html.slice(start, index + 1);
      }
    }
  }

  return null;
}

type InstagramHtmlMediaEntry = { type: "video" | "image"; url: string };

function pushUniqueMedia(
  items: InstagramHtmlMediaEntry[],
  candidate: InstagramHtmlMediaEntry | null | undefined
) {
  if (!candidate?.url || !candidate.url.startsWith("http")) return;
  if (items.some((item) => item.url === candidate.url)) return;
  items.push(candidate);
}

function walkInstagramStructuredMedia(value: unknown, items: InstagramHtmlMediaEntry[]) {
  if (!value || typeof value !== "object") return;

  if (Array.isArray(value)) {
    for (const item of value) {
      walkInstagramStructuredMedia(item, items);
    }
    return;
  }

  const record = value as Record<string, unknown>;
  if (typeof record.video_url === "string") {
    pushUniqueMedia(items, { type: "video", url: record.video_url });
  }
  if (typeof record.display_url === "string") {
    pushUniqueMedia(items, { type: "image", url: record.display_url });
  }

  const videoVersions = Array.isArray(record.video_versions) ? record.video_versions : [];
  for (const version of videoVersions) {
    if (version && typeof version === "object" && typeof (version as Record<string, unknown>).url === "string") {
      pushUniqueMedia(items, { type: "video", url: String((version as Record<string, unknown>).url) });
    }
  }

  const imageVersions = record.image_versions2;
  if (imageVersions && typeof imageVersions === "object") {
    const candidates = Array.isArray((imageVersions as Record<string, unknown>).candidates)
      ? ((imageVersions as Record<string, unknown>).candidates as Array<unknown>)
      : [];
    for (const candidate of candidates) {
      if (candidate && typeof candidate === "object" && typeof (candidate as Record<string, unknown>).url === "string") {
        pushUniqueMedia(items, { type: "image", url: String((candidate as Record<string, unknown>).url) });
      }
    }
  }

  for (const nested of Object.values(record)) {
    if (nested && typeof nested === "object") {
      walkInstagramStructuredMedia(nested, items);
    }
  }
}

function extractInstagramStructuredMediaUrls(html: string): InstagramHtmlMediaEntry[] {
  const items: InstagramHtmlMediaEntry[] = [];
  const candidateKeys = ["xdt_shortcode_media", "edge_sidecar_to_children", "items"];

  for (const key of candidateKeys) {
    const objectString = extractJsonObjectAfterKey(html, key);
    if (objectString) {
      try {
        walkInstagramStructuredMedia(JSON.parse(objectString), items);
      } catch {
        // Ignore malformed embedded JSON.
      }
    }

    const arrayString = extractJsonArrayAfterKey(html, key);
    if (arrayString) {
      try {
        walkInstagramStructuredMedia(JSON.parse(arrayString), items);
      } catch {
        // Ignore malformed embedded JSON.
      }
    }
  }

  return items;
}

function httpGetBuffer(url: string, referer: string, redirects = 0): Promise<{ buffer: Buffer; contentType: string }> {
  return new Promise((resolve, reject) => {
    https
      .get(
        url,
        {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
            Referer: referer,
            "Accept-Language": "en-US,en;q=0.9",
          },
        },
        (response) => {
          const status = response.statusCode || 0;
          const location = response.headers.location;

          if ([301, 302, 303, 307, 308].includes(status) && location && redirects < 5) {
            const nextUrl = new URL(location, url).toString();
            response.resume();
            void httpGetBuffer(nextUrl, referer, redirects + 1).then(resolve, reject);
            return;
          }

          if (status < 200 || status >= 300) {
            response.resume();
            reject(new Error("INSTAGRAM_MEDIA_FETCH_FAILED"));
            return;
          }

          const chunks: Buffer[] = [];
          response.on("data", (chunk: Buffer | string) => {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          });
          response.on("end", () => {
            resolve({
              buffer: Buffer.concat(chunks),
              contentType:
                response.headers["content-type"]?.split(";")[0].trim() || "application/octet-stream",
            });
          });
        }
      )
      .on("error", reject);
  });
}

async function downloadRemoteFile(url: string, referer: string) {
  return httpGetBuffer(url, referer);
}

function getExtensionFromContentType(contentType: string): string {
  if (contentType.startsWith("image/jpeg")) return ".jpg";
  if (contentType.startsWith("image/png")) return ".png";
  if (contentType.startsWith("image/webp")) return ".webp";
  if (contentType.startsWith("video/mp4")) return ".mp4";
  if (contentType.startsWith("video/webm")) return ".webm";
  return "";
}

async function fetchInstagramHtml(parsedUrl: URL): Promise<string> {
  const { buffer } = await httpGetBuffer(parsedUrl.toString(), "https://www.instagram.com/");
  return buffer.toString("utf8");
}

async function tryInstagramHtmlSidecarFallback(
  parsedUrl: URL,
  safeBase: string
): Promise<InstagramRemoteMediaItem[]> {
  const html = await fetchInstagramHtml(parsedUrl);
  const items: InstagramRemoteMediaItem[] = [];
  const structuredMedia = [
    ...extractInstagramStructuredMediaUrls(html),
    ...extractInstagramHtmlMediaUrls(html),
  ].filter(
    (entry, index, list) => list.findIndex((candidate) => candidate.url === entry.url) === index
  );

  for (const [index, media] of structuredMedia.entries()) {
    const remote = await downloadRemoteFile(media.url, parsedUrl.toString());
    const ext =
      path.extname(new URL(media.url).pathname).toLowerCase() ||
      getExtensionFromContentType(remote.contentType) ||
      (media.type === "video" ? ".mp4" : ".jpg");

    if (!items.some((item) => item.buffer.equals(remote.buffer))) {
      items.push({
        name: `${safeBase}-${String(index + 1).padStart(2, "0")}${ext}`,
        buffer: remote.buffer,
        ext,
        contentType: remote.contentType,
      });
    }
  }

  if (items.length <= 1) {
    throw new Error(structuredMedia.length ? "INSTAGRAM_HTML_SIDECAR_EMPTY" : "INSTAGRAM_HTML_SIDECAR_NOT_FOUND");
  }

  return items;
}

function replaceFormatSelector(args: string[], selector: string): string[] {
  const next = [...args];
  const formatIndex = next.findIndex((value) => value === "-f");
  if (formatIndex >= 0 && formatIndex < next.length - 1) {
    next[formatIndex + 1] = selector;
    return next;
  }
  const urlArg = next.pop();
  if (urlArg) {
    next.push("-f", selector, urlArg);
  }
  return next;
}

async function tryInstagramHtmlFallback(parsedUrl: URL, requireVideo = false) {
  const html = await fetchInstagramHtml(parsedUrl);
  const structuredMedia = extractInstagramStructuredMediaUrls(html);
  const preferredStructured =
    structuredMedia.find((entry) => entry.type === "video") ||
    structuredMedia[0];

  if (preferredStructured) {
    if (requireVideo && preferredStructured.type !== "video") {
      throw new Error("INSTAGRAM_VIDEO_FALLBACK_UNAVAILABLE");
    }

    const { buffer, contentType } = await downloadRemoteFile(preferredStructured.url, parsedUrl.toString());
    return {
      buffer,
      ext:
        path.extname(new URL(preferredStructured.url).pathname).toLowerCase() ||
        getExtensionFromContentType(contentType) ||
        (preferredStructured.type === "video" ? ".mp4" : ".jpg"),
      contentType,
    };
  }

  const ogVideo = readMetaContent(html, "og:video");
  const ogImage = readMetaContent(html, "og:image");

  if (ogVideo) {
    const { buffer, contentType } = await downloadRemoteFile(ogVideo, parsedUrl.toString());
    return {
      buffer,
      ext: path.extname(new URL(ogVideo).pathname).toLowerCase() || getExtensionFromContentType(contentType) || ".mp4",
      contentType,
    };
  }

  if (ogImage) {
    if (requireVideo) {
      throw new Error("INSTAGRAM_VIDEO_FALLBACK_UNAVAILABLE");
    }
    const { buffer, contentType } = await downloadRemoteFile(ogImage, parsedUrl.toString());
    return {
      buffer,
      ext: path.extname(new URL(ogImage).pathname).toLowerCase() || getExtensionFromContentType(contentType) || ".jpg",
      contentType,
    };
  }

  throw new Error("INSTAGRAM_HTML_FALLBACK_UNAVAILABLE");
}

async function tryInstagramOEmbedFallback(parsedUrl: URL): Promise<InstagramFallbackResult> {
  const oembedUrl = `https://www.instagram.com/api/v1/oembed/?url=${encodeURIComponent(parsedUrl.toString())}`;
  const { buffer } = await httpGetBuffer(oembedUrl, "https://www.instagram.com/");
  const json = JSON.parse(buffer.toString("utf8")) as InstagramOEmbedResponse;
  const thumbnailUrl = json.thumbnail_url?.trim();

  if (!thumbnailUrl) {
    throw new Error("INSTAGRAM_OEMBED_FALLBACK_UNAVAILABLE");
  }

  const remote = await downloadRemoteFile(thumbnailUrl, parsedUrl.toString());
  return {
    buffer: remote.buffer,
    ext:
      path.extname(new URL(thumbnailUrl).pathname).toLowerCase() ||
      getExtensionFromContentType(remote.contentType) ||
      ".jpg",
    contentType: remote.contentType,
  };
}

async function tryInstagramPublicFallback(
  parsedUrl: URL,
  requireVideo = false
): Promise<InstagramFallbackResult> {
  try {
    return await tryInstagramHtmlFallback(parsedUrl, requireVideo);
  } catch {
    if (requireVideo) {
      throw new Error("INSTAGRAM_VIDEO_FALLBACK_UNAVAILABLE");
    }
    return tryInstagramOEmbedFallback(parsedUrl);
  }
}

function getInstagramShortcode(parsedUrl: URL): string | null {
  const parts = parsedUrl.pathname.split("/").filter(Boolean);
  if (parts.length < 2) return null;
  return parts[1] || null;
}

async function readInstagramInstaloaderMetadata(shortcode: string): Promise<InstagramInstaloaderResult> {
  const script = `
import json, sys
try:
    import instaloader
    from instaloader import Post
    loader = instaloader.Instaloader(
        download_pictures=False,
        download_videos=False,
        download_video_thumbnails=False,
        save_metadata=False,
        compress_json=False,
    )
    post = Post.from_shortcode(loader.context, sys.argv[1])
    items = []
    if post.typename == "GraphSidecar":
        for idx, node in enumerate(post.get_sidecar_nodes(), 1):
            media_url = node.video_url if node.is_video else node.display_url
            if media_url:
                items.append({"index": idx, "url": media_url, "is_video": bool(node.is_video)})
    else:
        media_url = post.video_url if post.is_video else post.url
        if media_url:
            items.append({"index": 1, "url": media_url, "is_video": bool(post.is_video)})
    print(json.dumps({"typename": post.typename, "items": items}, ensure_ascii=False))
except Exception as exc:
    sys.stderr.write(str(exc))
    sys.exit(1)
`.trim();

  const { stdout } = await runCommandWithCandidates(getPythonCandidates(), ["-c", script, shortcode]);
  return JSON.parse(stdout.trim()) as InstagramInstaloaderResult;
}

async function tryInstagramInstaloaderFallback(
  parsedUrl: URL,
  safeBase: string
): Promise<InstagramRemoteMediaItem[]> {
  const shortcode = getInstagramShortcode(parsedUrl);
  if (!shortcode) {
    throw new Error("INSTAGRAM_SHORTCODE_NOT_FOUND");
  }

  const metadata = await readInstagramInstaloaderMetadata(shortcode);
  if (!metadata.items?.length) {
    throw new Error("INSTAGRAM_INSTALOADER_EMPTY");
  }

  const isMultiItem = metadata.items.length > 1;
  const files: InstagramRemoteMediaItem[] = [];

  for (const item of metadata.items) {
    const remote = await downloadRemoteFile(item.url, parsedUrl.toString());
    const ext =
      path.extname(new URL(item.url).pathname).toLowerCase() ||
      getExtensionFromContentType(remote.contentType) ||
      (item.is_video ? ".mp4" : ".jpg");
    const suffix = isMultiItem ? `-${String(item.index).padStart(2, "0")}` : "";
    files.push({
      name: `${safeBase}${suffix}${ext}`,
      buffer: remote.buffer,
      ext,
      contentType: remote.contentType,
    });
  }

  return files;
}

async function buildZipResponseFromItems(
  items: Array<{ name: string; buffer: Buffer }>,
  zipName: string,
  queueTier: string
) {
  const zip = new JSZip();
  for (const item of items) {
    zip.file(item.name, item.buffer);
  }
  const zipBuffer = await zip.generateAsync({ type: "uint8array" });
  return new NextResponse(Buffer.from(zipBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${zipName}"`,
      "Cache-Control": "no-store",
      "X-Processing-Tier": queueTier,
    },
  });
}

async function collectOutputFiles(tempRoot: string, allowedExtensions: string[]) {
  const entries = await fs.readdir(tempRoot, { withFileTypes: true });
  const files = await Promise.all(
    entries
      .filter((entry) => entry.isFile())
      .map(async (entry) => {
        const full = path.join(tempRoot, entry.name);
        const stat = await fs.stat(full);
        return {
          full,
          name: entry.name,
          ext: path.extname(entry.name).toLowerCase(),
          stat,
        };
      })
  );

  return files
    .filter((file) => allowedExtensions.includes(file.ext) && file.stat.size > 0)
    .sort((a, b) => a.name.localeCompare(b.name));
}

function pickPrintedOutputFile(
  stdout: string,
  allowedExtensions: string[],
  tempRoot: string
): { full: string; name: string; ext: string } | null {
  const lines = stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  for (const line of lines.reverse()) {
    const candidateLine = line.match(/"([^"]+\.[a-z0-9]{2,5})"/i)?.[1] || line;
    const resolvedPath = path.isAbsolute(candidateLine)
      ? candidateLine
      : path.join(tempRoot, path.basename(candidateLine));
    const ext = path.extname(resolvedPath).toLowerCase();
    if (!allowedExtensions.includes(ext)) continue;
    if (!existsSync(resolvedPath)) continue;
    return {
      full: resolvedPath,
      name: path.basename(resolvedPath),
      ext,
    };
  }

  return null;
}

function canonicalizeDownloadUrl(parsedUrl: URL, source: Source): string {
  if (source !== "youtube") {
    return parsedUrl.toString();
  }

  const normalized = new URL(parsedUrl.toString());
  normalized.searchParams.delete("list");
  normalized.searchParams.delete("index");
  normalized.searchParams.delete("start_radio");
  normalized.searchParams.delete("pp");

  return normalized.toString();
}

async function pickOutputFile(
  tempRoot: string,
  allowedExtensions: string[]
): Promise<{ full: string; name: string; ext: string }> {
  const files = await collectOutputFiles(tempRoot, allowedExtensions);
  const picked = files.sort((a, b) => b.stat.mtimeMs - a.stat.mtimeMs)[0];
  if (!picked) {
    throw new Error("OUTPUT_NOT_FOUND");
  }
  return picked;
}

function buildZipName(parsedUrl: URL): string {
  const base = parsedUrl.pathname.split("/").filter(Boolean).pop() || "instagram-post";
  return `${sanitizeBaseName(base)}.zip`;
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
  let instagramInstaloaderError: string | null = null;
  let sourceUrlForLog: string | null = null;
  let sourceForLog: Source = "youtube";
  let qualityForLog: Quality = "1080";
  let exportTypeForLog: ExportType = "mp4";
  let audioOnlyForLog = false;
  let modeForLog: DownloadMode = "video";
  let ytStdout = "";
  try {
    const formData = await req.formData();
    const urlRaw = String(formData.get("url") || "").trim();
    const sourceRaw = String(formData.get("source") || "youtube").toLowerCase();
    const qualityRaw = String(formData.get("quality") || "1080").toLowerCase();
    const audioOnlyRaw = String(formData.get("audioOnly") || "0").toLowerCase();
    const audioFormatRaw = String(formData.get("audioFormat") || "mp3").toLowerCase();
    const exportTypeRaw = String(formData.get("exportType") || "mp4").toLowerCase();
    const downloadModeRaw = String(formData.get("downloadMode") || "video").toLowerCase();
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
    const exportType: ExportType =
      exportTypeRaw === "webm" || exportTypeRaw === "mkv"
        ? (exportTypeRaw as ExportType)
        : "mp4";
    const downloadMode: DownloadMode =
      downloadModeRaw === "instagram_post" ? "instagram_post" : "video";
    sourceForLog = source;
    qualityForLog = quality;
    exportTypeForLog = exportType;
    audioOnlyForLog = audioOnly;
    modeForLog = downloadMode;
    const priorityRequested =
      queueTier === "PRO" &&
      (priorityRaw === "1" || priorityRaw === "true" || priorityRaw === "yes" || priorityRaw === "on");

    if (!urlRaw || urlRaw.length > 2000) {
      return NextResponse.json({ error: "Provide a valid media URL." }, { status: 400 });
    }

    const parsedUrl = ensureSupportedUrl(urlRaw, source);
    sourceUrlForLog = parsedUrl.toString();
    const downloadUrl = canonicalizeDownloadUrl(parsedUrl, source);
    const safeBase = sanitizeBaseName(
      parsedUrl.pathname.split("/").filter(Boolean).pop() || source
    );
    const instagramPath = parsedUrl.pathname.toLowerCase();
    const isInstagramPostDownload = source === "instagram" && instagramPath.startsWith("/p/");
    const requiresInstagramVideo = source === "instagram" && !isInstagramPostDownload;

    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "unifypdf-media-"));
    const outputTemplate = isInstagramPostDownload
      ? path.join(tempRoot, "media-item-%(autonumber)s.%(ext)s")
      : path.join(tempRoot, "media-download.%(ext)s");
    const ffmpegLocation = resolveFfmpegLocation();
    const ffmpegAvailable = Boolean(ffmpegLocation);

    const args: string[] = [
      "--no-warnings",
      "--restrict-filenames",
      "--print",
      "after_move:filepath",
      "-o",
      outputTemplate,
    ];
    if (!isInstagramPostDownload) {
      args.unshift("--no-playlist");
    }

    if (source === "youtube") {
      args.push("--js-runtimes", "node");
    }

    if (source === "instagram") {
      args.push(
        "--add-header",
        "User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
        "--add-header",
        "Referer: https://www.instagram.com/",
        "--add-header",
        "Accept-Language: en-US,en;q=0.9"
      );
    }

    if (ffmpegLocation) {
      args.push("--ffmpeg-location", ffmpegLocation);
    }

    if (!isInstagramPostDownload) {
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
    }

    args.push(downloadUrl);

    let instagramPostFallback: InstagramFallbackResult | null = null;
    let instagramInstaloaderItems: InstagramRemoteMediaItem[] | null = null;
    let instagramHtmlSidecarItems: InstagramRemoteMediaItem[] | null = null;
    if (source === "instagram") {
      try {
        instagramInstaloaderItems = await tryInstagramInstaloaderFallback(parsedUrl, safeBase);
      } catch (error) {
        instagramInstaloaderError =
          error instanceof Error ? error.message : "INSTAGRAM_INSTALOADER_UNAVAILABLE";
        // Fall back to yt-dlp or public scraping below.
      }

      if (isInstagramPostDownload && !instagramInstaloaderItems?.length) {
        try {
          instagramHtmlSidecarItems = await tryInstagramHtmlSidecarFallback(parsedUrl, safeBase);
        } catch {
          // Fall back to yt-dlp/public single-file scraping below.
        }
      }
    }

    try {
      if (source !== "instagram" || !instagramInstaloaderItems?.length) {
        await runWithProcessingQueue(queueTier, { priority: priorityRequested }, async () => {
          const result = await runCommandWithCandidates(getYtDlpCandidates(), args);
          ytStdout = result.stdout;
        });
      }
    } catch (error) {
      const primaryMessage = error instanceof Error ? error.message : "DOWNLOAD_FAILED";
      const canRetryWithBestAvailable =
        !audioOnly &&
        !isInstagramPostDownload &&
        (primaryMessage.includes("Requested format is not available") ||
          primaryMessage === "OUTPUT_NOT_FOUND");

      if (canRetryWithBestAvailable) {
        const relaxedArgs = replaceFormatSelector(
          args,
          source === "instagram"
            ? "best[ext=mp4]/best"
            : ffmpegAvailable
              ? "bestvideo+bestaudio/best"
              : "best[ext=mp4]/best"
        );

        try {
          await runWithProcessingQueue(queueTier, { priority: priorityRequested }, async () => {
            const result = await runCommandWithCandidates(getYtDlpCandidates(), relaxedArgs);
            ytStdout = result.stdout;
          });
        } catch {
          // Continue into Instagram/public fallbacks below.
        }
      }

      try {
        if (source === "instagram" && !instagramInstaloaderItems?.length) {
          instagramInstaloaderItems = await tryInstagramInstaloaderFallback(parsedUrl, safeBase);
        }
      } catch (instaloaderRetryError) {
        instagramInstaloaderError =
          instaloaderRetryError instanceof Error
            ? instaloaderRetryError.message
            : instagramInstaloaderError;
        try {
          if (source === "instagram") {
            instagramPostFallback = await tryInstagramPublicFallback(parsedUrl, !isInstagramPostDownload);
          }
        } catch {
          throw error;
        }
      }
    }

    if (isInstagramPostDownload && instagramInstaloaderItems?.length) {
      if (instagramInstaloaderItems.length > 1) {
        return buildZipResponseFromItems(instagramInstaloaderItems, buildZipName(parsedUrl), queueTier);
      }
      const item = instagramInstaloaderItems[0];
      return new NextResponse(new Uint8Array(item.buffer), {
        status: 200,
        headers: {
          "Content-Type": item.contentType,
          "Content-Disposition": `attachment; filename="${item.name}"`,
          "Cache-Control": "no-store",
          "X-Processing-Tier": queueTier,
        },
      });
    }

    if (isInstagramPostDownload && instagramHtmlSidecarItems?.length) {
      return buildZipResponseFromItems(instagramHtmlSidecarItems, buildZipName(parsedUrl), queueTier);
    }

    if (isInstagramPostDownload && instagramPostFallback) {
      return new NextResponse(new Uint8Array(instagramPostFallback.buffer), {
        status: 200,
        headers: {
          "Content-Type": instagramPostFallback.contentType,
          "Content-Disposition": `attachment; filename="${safeBase}${instagramPostFallback.ext}"`,
          "Cache-Control": "no-store",
          "X-Processing-Tier": queueTier,
        },
      });
    }

    if (isInstagramPostDownload) {
      const mediaFiles = await collectOutputFiles(tempRoot, [
        ...Object.keys(IMAGE_CONTENT_TYPES),
        ...Object.keys(VIDEO_CONTENT_TYPES),
      ]);

      if (mediaFiles.length <= 1) {
        try {
          const instaloaderItems = await tryInstagramInstaloaderFallback(parsedUrl, safeBase);
          if (instaloaderItems.length > mediaFiles.length) {
            if (instaloaderItems.length > 1) {
              return buildZipResponseFromItems(instaloaderItems, buildZipName(parsedUrl), queueTier);
            }
            const item = instaloaderItems[0];
            return new NextResponse(new Uint8Array(item.buffer), {
              status: 200,
              headers: {
                "Content-Type": item.contentType,
                "Content-Disposition": `attachment; filename="${item.name}"`,
                "Cache-Control": "no-store",
                "X-Processing-Tier": queueTier,
              },
            });
          }
        } catch {
          // Fall back to yt-dlp output or oEmbed/HTML below.
        }
      }

      if (mediaFiles.length === 0) {
        const fallback = await tryInstagramPublicFallback(parsedUrl);
        return new NextResponse(new Uint8Array(fallback.buffer), {
          status: 200,
          headers: {
            "Content-Type": fallback.contentType,
            "Content-Disposition": `attachment; filename="${safeBase}${fallback.ext}"`,
            "Cache-Control": "no-store",
            "X-Processing-Tier": queueTier,
          },
        });
      }

      if (mediaFiles.length === 1) {
        const single = mediaFiles[0];
        const buffer = await fs.readFile(single.full);
        return new NextResponse(new Uint8Array(buffer), {
          status: 200,
          headers: {
            "Content-Type": getMediaContentType(single.ext),
            "Content-Disposition": `attachment; filename="${safeBase}${single.ext}"`,
            "Cache-Control": "no-store",
            "X-Processing-Tier": queueTier,
          },
        });
      }

      const videoFiles = mediaFiles.filter((file) => file.ext in VIDEO_CONTENT_TYPES);
      const imageFiles = mediaFiles.filter((file) => file.ext in IMAGE_CONTENT_TYPES);

      if (videoFiles.length === 1 && imageFiles.length <= 1) {
        const picked = videoFiles[0];
        const buffer = await fs.readFile(picked.full);
        return new NextResponse(new Uint8Array(buffer), {
          status: 200,
          headers: {
            "Content-Type": getMediaContentType(picked.ext),
            "Content-Disposition": `attachment; filename="${safeBase}${picked.ext}"`,
            "Cache-Control": "no-store",
            "X-Processing-Tier": queueTier,
          },
        });
      }

      if (imageFiles.length === 1 && videoFiles.length === 0) {
        const picked = imageFiles[0];
        const buffer = await fs.readFile(picked.full);
        return new NextResponse(new Uint8Array(buffer), {
          status: 200,
          headers: {
            "Content-Type": getMediaContentType(picked.ext),
            "Content-Disposition": `attachment; filename="${safeBase}${picked.ext}"`,
            "Cache-Control": "no-store",
            "X-Processing-Tier": queueTier,
          },
        });
      }

      const zipItems = await Promise.all(
        mediaFiles.map(async (file) => ({
          name: file.name,
          buffer: await fs.readFile(file.full),
        }))
      );

      return buildZipResponseFromItems(zipItems, buildZipName(parsedUrl), queueTier);
    }

    if (source === "instagram" && instagramInstaloaderItems?.length) {
      const preferredItem =
        instagramInstaloaderItems.find((item) => item.ext in VIDEO_CONTENT_TYPES) ||
        instagramInstaloaderItems[0];

      if (requiresInstagramVideo && !(preferredItem.ext in VIDEO_CONTENT_TYPES)) {
        throw new Error("OUTPUT_NOT_FOUND");
      }

      return new NextResponse(new Uint8Array(preferredItem.buffer), {
        status: 200,
        headers: {
          "Content-Type": preferredItem.contentType,
          "Content-Disposition": `attachment; filename="${preferredItem.name}"`,
          "Cache-Control": "no-store",
          "X-Processing-Tier": queueTier,
        },
      });
    }

    if (source === "instagram" && !isInstagramPostDownload) {
      try {
        const fallback =
          instagramPostFallback || (await tryInstagramPublicFallback(parsedUrl, true));
        if (!fallback.contentType.startsWith("image/")) {
          return new NextResponse(new Uint8Array(fallback.buffer), {
            status: 200,
            headers: {
              "Content-Type": fallback.contentType,
              "Content-Disposition": `attachment; filename="${safeBase}${fallback.ext}"`,
              "Cache-Control": "no-store",
              "X-Processing-Tier": queueTier,
            },
          });
        }
      } catch {
        // Fall through to yt-dlp output detection below.
      }
    }

    if (
      source === "instagram" &&
      instagramPostFallback &&
      (isInstagramPostDownload || !instagramPostFallback.contentType.startsWith("image/"))
    ) {
      return new NextResponse(new Uint8Array(instagramPostFallback.buffer), {
        status: 200,
        headers: {
          "Content-Type": instagramPostFallback.contentType,
          "Content-Disposition": `attachment; filename="${safeBase}${instagramPostFallback.ext}"`,
          "Cache-Control": "no-store",
          "X-Processing-Tier": queueTier,
        },
      });
    }

    const allowedOutputExtensions = audioOnly
      ? Object.keys(AUDIO_CONTENT_TYPES)
      : Object.keys(VIDEO_CONTENT_TYPES);
    const outputFile =
      pickPrintedOutputFile(ytStdout, allowedOutputExtensions, tempRoot) ||
      (await pickOutputFile(tempRoot, allowedOutputExtensions));
    const buffer = await fs.readFile(outputFile.full);
    const filename = `${safeBase}${outputFile.ext || (audioOnly ? ".mp3" : ".mp4")}`;

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": getMediaContentType(outputFile.ext),
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
        "X-Processing-Tier": queueTier,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Download failed.";
    await logToolFailure({
      actorId: auth.ok ? auth.user.id : null,
      tool: sourceForLog === "instagram" ? "media-download-instagram" : "media-download-youtube",
      route: "/api/tools/media-download",
      errorMessage: message,
      sourceUrl: sourceUrlForLog || null,
      metadata: {
        source: sourceForLog,
        quality: qualityForLog,
        exportType: exportTypeForLog,
        audioOnly: audioOnlyForLog,
        mode: modeForLog,
      },
      ipAddress:
        req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        req.headers.get("x-real-ip") ||
        null,
      userAgent: req.headers.get("user-agent"),
    });
    if (message === "INVALID_URL" || message === "UNSUPPORTED_URL") {
      return NextResponse.json(
        { error: "Only valid YouTube links, Instagram Reels URLs, or Instagram post URLs are supported." },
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
    if (
      message.includes("ENOENT") ||
      message.includes("YT_DLP_UNAVAILABLE") ||
      message.includes("No module named yt_dlp")
    ) {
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
    if (
      message.includes("No module named instaloader") ||
      instagramInstaloaderError?.includes("No module named instaloader")
    ) {
      return NextResponse.json(
        { error: "Instagram support needs instaloader on the server. Install it and retry this URL." },
        { status: 500 }
      );
    }
    if (message.includes("Requested format is not available")) {
      return NextResponse.json(
        { error: "Requested quality is unavailable for this URL. Try Best Available or MP4." },
        { status: 422 }
      );
    }
    if (message === "OUTPUT_NOT_FOUND") {
      return NextResponse.json(
        { error: "Unable to generate downloadable output for this URL. Try Best Available or MP4, or verify the post is public." },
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
