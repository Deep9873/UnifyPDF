"use client";

import { useMemo, useState } from "react";
import { Link2, Clapperboard } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { ProcessButton } from "@/components/tools/process-button";

type Source = "youtube" | "instagram";
type Quality = "source" | "1080" | "720" | "480" | "360" | "240";
type ExportType = "mp4" | "webm" | "mkv";

type Props = {
  title: string;
  description: string;
  source: Source;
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

export function MediaDownloaderTool({ title, description, source }: Props) {
  const [url, setUrl] = useState("");
  const [quality, setQuality] = useState<Quality>("1080");
  const [exportType, setExportType] = useState<ExportType>("mp4");
  const [outputName, setOutputName] = useState("download.mp4");

  const placeholder = useMemo(() => {
    if (source === "instagram") {
      return "https://www.instagram.com/reel/...";
    }
    return "https://www.youtube.com/watch?v=... or https://www.youtube.com/shorts/...";
  }, [source]);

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
      form.append("priorityProcessing", options?.priority ? "1" : "0");

      const res = await fetch("/api/tools/media-download", {
        method: "POST",
        body: form,
      });

      if (!res.ok) {
        const maybeJson = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(maybeJson?.error || "Download failed.");
      }

      const filename = parseFilenameFromDisposition(res.headers.get("Content-Disposition"));
      if (filename) {
        setOutputName(filename);
      } else {
        setOutputName(`video.${exportType}`);
      }

      return await res.blob();
    } catch (error) {
      console.error("Media downloader failed:", error);
      return null;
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
          <label className="mb-2 block text-sm font-semibold text-gray-700">Video / Reel URL</label>
          <div className="relative">
            <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder={placeholder}
              className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-3 text-sm text-gray-800 outline-none transition focus:border-primary-300 focus:ring-2 focus:ring-primary-100"
            />
          </div>
          <p className="mt-2 text-xs text-gray-500">
            Download only content you own or are authorized to download.
          </p>
        </div>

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
