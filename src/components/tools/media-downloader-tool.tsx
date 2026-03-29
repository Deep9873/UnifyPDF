"use client";

import { useMemo, useState } from "react";
import { Link2, Clapperboard, Image as ImageIcon, Layers3 } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { ProcessButton } from "@/components/tools/process-button";
import { buildApiUrl } from "@/lib/client/api-base";
import { fetchWithRetry } from "@/lib/client/fetch-with-retry";
import { normalizeClientError } from "@/lib/client/api-error";

type Source = "youtube" | "instagram";
type Quality = "source" | "1080" | "720" | "480" | "360" | "240";
type ExportType = "mp4" | "webm" | "mkv";
type DownloadMode = "video" | "instagram_post";

type Props = {
  title: string;
  description: string;
  source: Source;
  placeholder?: string;
  mode?: DownloadMode;
};

const QUALITY_OPTIONS: Array<{ value: Quality; label: string }> = [
  { value: "source", label: "Best Available (Source)" },
  { value: "1080", label: "1080p (Full HD)" },
  { value: "720", label: "720p (HD)" },
  { value: "480", label: "480p" },
  { value: "360", label: "360p" },
  { value: "240", label: "240p" },
];

function parseFilenameFromDisposition(contentDisposition: string | null): string | null {
  if (!contentDisposition) return null;
  const quoted = contentDisposition.match(/filename="([^"]+)"/i);
  if (quoted?.[1]) return quoted[1];
  const plain = contentDisposition.match(/filename=([^;]+)/i);
  return plain?.[1]?.trim() || null;
}

function inferFilenameFromType(
  blobType: string,
  exportType: ExportType,
  isInstagramPostMode: boolean
): string {
  if (blobType.includes("application/zip")) return "instagram-post.zip";
  if (blobType.includes("image/jpeg")) return "instagram-post.jpg";
  if (blobType.includes("image/png")) return "instagram-post.png";
  if (blobType.includes("image/webp")) return "instagram-post.webp";
  if (blobType.includes("video/webm")) return "video.webm";
  if (blobType.includes("video/x-matroska")) return "video.mkv";
  if (blobType.includes("video/")) return "video.mp4";
  return isInstagramPostMode ? "instagram-post.zip" : `video.${exportType}`;
}

export function MediaDownloaderTool({
  title,
  description,
  source,
  placeholder,
  mode = "video",
}: Props) {
  const [url, setUrl] = useState("");
  const [quality, setQuality] = useState<Quality>(mode === "instagram_post" ? "source" : "1080");
  const [exportType, setExportType] = useState<ExportType>("mp4");
  const [outputName, setOutputName] = useState(
    mode === "instagram_post" ? "instagram-post.zip" : "download.mp4"
  );
  const isInstagramPostMode = mode === "instagram_post";

  const defaultPlaceholder = useMemo(() => {
    if (isInstagramPostMode) {
      return "https://www.instagram.com/p/...";
    }
    if (source === "instagram") {
      return "https://www.instagram.com/reel/...";
    }
    return "https://www.youtube.com/watch?v=... or https://www.youtube.com/shorts/...";
  }, [isInstagramPostMode, source]);

  const handleDownload = async (options?: {
    priority?: boolean;
  }): Promise<Blob | null> => {
    try {
      const form = new FormData();
      form.append("url", url.trim());
      form.append("source", source);
      form.append("quality", quality);
      form.append("audioOnly", "0");
      form.append("audioFormat", "mp3");
      form.append("exportType", exportType);
      form.append("downloadMode", mode);
      form.append("priorityProcessing", options?.priority ? "1" : "0");

      const res = await fetchWithRetry(buildApiUrl("/api/tools/media-download"), {
        method: "POST",
        body: form,
        credentials: "include",
      });

      if (!res.ok) {
        const maybeJson = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(maybeJson?.error || "Download failed.");
      }

      const blob = await res.blob();
      const filename = parseFilenameFromDisposition(res.headers.get("Content-Disposition"));
      const finalName = filename || inferFilenameFromType(blob.type, exportType, isInstagramPostMode);
      setOutputName(finalName);
      const namedBlob = blob as Blob & { name?: string };
      namedBlob.name = finalName;
      return namedBlob;
    } catch (error) {
      console.error("Media downloader failed:", error);
      throw new Error(normalizeClientError(error, "Download failed."));
    }
  };

  return (
    <ToolLayout
      title={title}
      description={description}
      icon={Clapperboard}
      color="text-brand-primary"
      bgColor="bg-purple-50"
    >
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <label className="mb-2 block text-sm font-semibold text-gray-700">
            {isInstagramPostMode
              ? "Instagram Post URL"
              : source === "youtube"
                ? "Video / Shorts URL"
                : "Video / Reel URL"}
          </label>
          <div className="relative">
            <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder={placeholder || defaultPlaceholder}
              className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-3 text-sm text-gray-800 outline-none transition focus:border-primary-300 focus:ring-2 focus:ring-primary-100"
            />
          </div>
          <p className="mt-2 text-xs text-gray-500">
            Download only content you own or are authorized to download.
          </p>
        </div>

        {isInstagramPostMode ? (
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-pink-100 bg-pink-50 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-pink-700">
                  <ImageIcon className="h-4 w-4" />
                  Image posts
                </div>
                <p className="mt-2 text-xs leading-6 text-gray-600">
                  Download in the post&apos;s original image format and available resolution. No fake MP4 or 1080p conversion is applied.
                </p>
              </div>
              <div className="rounded-2xl border border-violet-100 bg-violet-50 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-violet-700">
                  <Layers3 className="h-4 w-4" />
                  Carousel posts
                </div>
                <p className="mt-2 text-xs leading-6 text-gray-600">
                  Multi-item posts are bundled as a ZIP so every image or video from the post is preserved.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm space-y-4">
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">Video Quality</label>
              <select
                value={quality}
                onChange={(e) => setQuality(e.target.value as Quality)}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none focus:border-primary-300 focus:ring-2 focus:ring-primary-100"
              >
                {QUALITY_OPTIONS.map((q) => (
                  <option key={q.value} value={q.value}>
                    {q.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">Export Type</label>
              <select
                value={exportType}
                onChange={(e) => setExportType(e.target.value as ExportType)}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none focus:border-primary-300 focus:ring-2 focus:ring-primary-100"
              >
                <option value="mp4">MP4</option>
                <option value="webm">WEBM</option>
                <option value="mkv">MKV</option>
              </select>
              <p className="mt-1 text-xs text-gray-500">
                MP4 is recommended for maximum compatibility.
              </p>
            </div>
          </div>
        )}

        <ProcessButton
          onProcess={handleDownload}
          label="Download Now"
          processingLabel="Fetching media..."
          outputFilename={outputName}
          disabled={!url.trim()}
        />
      </div>
    </ToolLayout>
  );
}


