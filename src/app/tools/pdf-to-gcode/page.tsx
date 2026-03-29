"use client";

import { useMemo, useState } from "react";
import { Cpu } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { PDFPreview } from "@/components/tools/pdf-preview";
import { buildApiUrl } from "@/lib/client/api-base";
import { getApiErrorMessage, normalizeClientError } from "@/lib/client/api-error";
import { fetchWithRetry } from "@/lib/client/fetch-with-retry";
import { useFileStore } from "@/lib/store";

type CadUnit = "pt" | "in" | "mm" | "cm" | "m";

export default function PdfToGcodePage() {
  const { files, activeIndex } = useFileStore();
  const [unit, setUnit] = useState<CadUnit>("mm");
  const [scale, setScale] = useState("1");

  const outputName = useMemo(() => {
    const sourceName = files[activeIndex]?.name || "document.pdf";
    return `${sourceName.replace(/\.pdf$/i, "")}.gcode`;
  }, [files, activeIndex]);

  const parsedScale = useMemo(() => {
    const n = Number(scale);
    return Number.isFinite(n) && n > 0 ? n : 1;
  }, [scale]);

  const unitMultiplier = useMemo(() => {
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
  }, [unit]);

  const previewWidth = 200 * unitMultiplier * parsedScale;
  const previewHeight = 120 * unitMultiplier * parsedScale;

  const handleConvert = async (options?: {
    priority?: boolean;
    fileOverride?: { file: File; name: string; size: number };
  }): Promise<Blob | null> => {
    const sourceFile = options?.fileOverride?.file || files[activeIndex]?.file;
    if (!sourceFile) return null;
    try {
      const formData = new FormData();
      formData.append("file", sourceFile);
      formData.append("unit", unit);
      formData.append("scale", scale);
      formData.append("priorityProcessing", options?.priority ? "1" : "0");

      const response = await fetchWithRetry(buildApiUrl("/api/convert/pdf-to-gcode"), {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) {
        const message = await getApiErrorMessage(response, "PDF to GCode conversion failed.");
        console.error("PDF to GCode failed:", message);
        throw new Error(message);
      }

      return await response.blob();
    } catch (error) {
      console.error("PDF to GCode failed:", error);
      throw new Error(normalizeClientError(error, "PDF to GCode conversion failed."));
    }
  };

  return (
    <ToolLayout
      title="PDF to GCode"
      description="Convert vector PDF paths to CNC-ready GCode with adjustable unit and scale."
      icon={Cpu}
      color="text-teal-700"
      bgColor="bg-teal-50"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <FileUploadZone
            multiple={true}
            maxFiles={20}
            label="Drop your vector PDF here"
            description="For CNC/vector PDFs. Scanned/raster PDFs are not supported."
          />

          {files.length > 0 && (
            <div className="space-y-4 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">Output Unit</label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as CadUnit)}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-transparent focus:ring-2 focus:ring-primary-500"
                >
                  <option value="mm">Millimeter (mm)</option>
                  <option value="cm">Centimeter (cm)</option>
                  <option value="m">Meter (m)</option>
                  <option value="in">Inch (in)</option>
                  <option value="pt">Point (pt)</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">Scale</label>
                <input
                  type="number"
                  min="0.0001"
                  max="1000"
                  step="0.1"
                  value={scale}
                  onChange={(e) => setScale(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-transparent focus:ring-2 focus:ring-primary-500"
                  placeholder="1"
                />
              </div>

              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <p className="mb-2 text-sm font-semibold text-gray-800">Live Output Preview</p>
                <p className="mb-3 text-xs text-gray-600">
                  Example path extents for a 200pt x 120pt source at <span className="font-semibold">{unit}</span> and
                  scale <span className="font-semibold">{parsedScale}</span>.
                </p>
                <div className="rounded-lg border border-gray-200 bg-white p-3">
                  <div className="relative h-28 w-full overflow-hidden rounded-md bg-[linear-gradient(to_right,#f8fafc_1px,transparent_1px),linear-gradient(to_bottom,#f8fafc_1px,transparent_1px)] [background-size:16px_16px]">
                    <svg
                      className="absolute left-2 top-2"
                      width={Math.max(40, Math.min(240, previewWidth * 2 + 20))}
                      height={Math.max(24, Math.min(140, previewHeight * 2 + 20))}
                      viewBox="0 0 240 140"
                      fill="none"
                    >
                      <path d="M10 120 L10 20 L180 20 L180 120 Z M30 100 L160 40" stroke="#0f766e" strokeWidth="2" />
                    </svg>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-md border border-gray-200 bg-gray-50 px-2 py-1.5">
                      <span className="text-gray-500">X Travel</span>
                      <p className="font-semibold text-gray-900">
                        {previewWidth.toFixed(3)} {unit}
                      </p>
                    </div>
                    <div className="rounded-md border border-gray-200 bg-gray-50 px-2 py-1.5">
                      <span className="text-gray-500">Y Travel</span>
                      <p className="font-semibold text-gray-900">
                        {previewHeight.toFixed(3)} {unit}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <ProcessButton
                onProcess={handleConvert}
                label="Convert to GCode"
                processingLabel="Converting paths..."
                outputFilename={outputName}
                enableBulkProcessing
              />
            </div>
          )}
        </div>

        <div className="relative">
          <div className="sticky top-24">
            <PDFPreview file={files[activeIndex]?.file} />
          </div>
        </div>
      </div>
    </ToolLayout>
  );
}


