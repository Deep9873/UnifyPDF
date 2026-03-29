"use client";

import { useMemo, useState } from "react";
import { DraftingCompass } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { buildApiUrl } from "@/lib/client/api-base";
import { getApiErrorMessage, normalizeClientError } from "@/lib/client/api-error";
import { fetchWithRetry } from "@/lib/client/fetch-with-retry";
import { PDFPreview } from "@/components/tools/pdf-preview";
import { useFileStore } from "@/lib/store";

type DxfUnit = "pt" | "in" | "mm" | "cm" | "m";

export default function PdfToDxfPage() {
    const { files, activeIndex } = useFileStore();
    const [unit, setUnit] = useState<DxfUnit>("mm");
    const [scale, setScale] = useState("1");

    const outputName = useMemo(() => {
        const sourceName = files[activeIndex]?.name || "document.pdf";
        return `${sourceName.replace(/\.pdf$/i, "")}.dxf`;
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

    const sampleWidthPt = 200;
    const sampleHeightPt = 120;
    const previewWidth = sampleWidthPt * unitMultiplier * parsedScale;
    const previewHeight = sampleHeightPt * unitMultiplier * parsedScale;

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

            const response = await fetchWithRetry(buildApiUrl("/api/convert/pdf-to-dxf"), {
                method: "POST",
                body: formData,
                credentials: "include",
            });

            if (!response.ok) {
                const message = await getApiErrorMessage(response, "PDF to DXF conversion failed.");
                console.error("PDF to DXF failed:", message);
                throw new Error(message);
            }

            return await response.blob();
        } catch (error) {
            console.error("PDF to DXF failed:", error);
            throw new Error(normalizeClientError(error, "PDF to DXF conversion failed."));
        }
    };

    return (
        <ToolLayout
            title="PDF to DXF"
            description="Convert vector PDF drawings to DXF with configurable unit and scale."
            icon={DraftingCompass}
            color="text-cyan-600"
            bgColor="bg-cyan-50"
        >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-6">
                    <FileUploadZone
                        multiple={true}
                        maxFiles={20}
                        label="Drop your vector PDF here"
                        description="Scanned/raster PDFs are not supported for DXF output"
                    />

                    {files.length > 0 && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">Output Unit</label>
                                <select
                                    value={unit}
                                    onChange={(e) => setUnit(e.target.value as DxfUnit)}
                                    className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-900 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                                >
                                    <option value="mm">Millimeter (mm)</option>
                                    <option value="cm">Centimeter (cm)</option>
                                    <option value="m">Meter (m)</option>
                                    <option value="in">Inch (in)</option>
                                    <option value="pt">Point (pt)</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-2">Scale</label>
                                <input
                                    type="number"
                                    min="0.0001"
                                    max="1000"
                                    step="0.1"
                                    value={scale}
                                    onChange={(e) => setScale(e.target.value)}
                                    className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-900 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                                    placeholder="1"
                                />
                            </div>

                            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                                <p className="text-sm font-semibold text-gray-800 mb-2">Live Output Preview</p>
                                <p className="text-xs text-gray-600 mb-3">
                                    Example object 200pt x 120pt converted to <span className="font-semibold">{unit}</span> with scale{" "}
                                    <span className="font-semibold">{parsedScale}</span>.
                                </p>
                                <div className="rounded-lg bg-white border border-gray-200 p-3">
                                    <div className="relative h-28 w-full overflow-hidden rounded-md bg-[linear-gradient(to_right,#f8fafc_1px,transparent_1px),linear-gradient(to_bottom,#f8fafc_1px,transparent_1px)] [background-size:16px_16px]">
                                        <div
                                            className="absolute left-3 top-3 rounded border-2 border-cyan-500/90 bg-cyan-100/30"
                                            style={{
                                                width: `${Math.max(40, Math.min(220, previewWidth * 2))}px`,
                                                height: `${Math.max(24, Math.min(120, previewHeight * 2))}px`,
                                            }}
                                        />
                                    </div>
                                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                                        <div className="rounded-md bg-gray-50 border border-gray-200 px-2 py-1.5">
                                            <span className="text-gray-500">Width</span>
                                            <p className="font-semibold text-gray-900">{previewWidth.toFixed(3)} {unit}</p>
                                        </div>
                                        <div className="rounded-md bg-gray-50 border border-gray-200 px-2 py-1.5">
                                            <span className="text-gray-500">Height</span>
                                            <p className="font-semibold text-gray-900">{previewHeight.toFixed(3)} {unit}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <ProcessButton
                                onProcess={handleConvert}
                                label="Convert to DXF"
                                processingLabel="Converting drawing..."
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


