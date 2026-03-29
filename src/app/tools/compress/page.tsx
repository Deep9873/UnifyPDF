"use client";

import { useState } from "react";
import { Minimize2, CheckCircle2, Info } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { PDFPreview } from "@/components/tools/pdf-preview";
import { buildApiUrl } from "@/lib/client/api-base";
import { fetchWithRetry } from "@/lib/client/fetch-with-retry";
import { useFileStore } from "@/lib/store";
import { cn, formatFileSize } from "@/lib/utils";

const COMPRESSION_LEVELS = [
    { id: "low", label: "Recommended", description: "Balanced quality & size", reduction: "~40%" },
    { id: "medium", label: "Extreme", description: "Smallest size, lower quality", reduction: "~70%" },
];

export default function CompressPDFPage() {
    const { files, activeIndex } = useFileStore();
    const [level, setLevel] = useState("low");
    const [targetSizeKb, setTargetSizeKb] = useState("");
    const [beforeSize, setBeforeSize] = useState<number | null>(null);
    const [afterSize, setAfterSize] = useState<number | null>(null);
    const [targetMessage, setTargetMessage] = useState<string | null>(null);
    const manualTargetActive = Number.isFinite(Number(targetSizeKb)) && Number(targetSizeKb) > 0;

    const handleCompress = async (options?: {
        priority?: boolean;
        fileOverride?: { file: File; name: string; size: number };
    }): Promise<Blob | null> => {
        const sourceFile = options?.fileOverride?.file || files[activeIndex]?.file;
        if (!sourceFile) return null;
        try {
            const file = sourceFile;
            setBeforeSize(file.size);
            setTargetMessage(null);

            const parsedTargetKb = Number(targetSizeKb);
            const hasTarget = Number.isFinite(parsedTargetKb) && parsedTargetKb > 0;
            const reductionMap: Record<string, number> = { low: 0.4, medium: 0.7 };
            const desiredReduction = reductionMap[level] ?? 0.4;
            const autoTargetKb = Math.max(
                1,
                Math.round((file.size * (1 - desiredReduction)) / 1024)
            );
            const effectiveTargetKb = hasTarget ? parsedTargetKb : autoTargetKb;

            const formData = new FormData();
            formData.append("file", file);
            formData.append("targetSizeKb", String(effectiveTargetKb));
            formData.append("level", level);
            formData.append("targetMode", hasTarget ? "manual" : "auto");
            formData.append("priorityProcessing", options?.priority ? "1" : "0");

            const res = await fetchWithRetry(buildApiUrl("/api/tools/compress"), {
                method: "POST",
                body: formData,
                credentials: "include",
            });

            if (!res.ok) {
                const raw = await res.text().catch(() => "");
                let errorMessage = "Server-side compression failed";
                if (raw) {
                    try {
                        const parsed = JSON.parse(raw) as { error?: string };
                        errorMessage = parsed?.error || errorMessage;
                    } catch {
                        errorMessage = raw.slice(0, 200);
                    }
                }
                throw new Error(errorMessage);
            }

            const serverBlob = await res.blob();
            const reached = res.headers.get("X-Compression-Reached") === "true";
            const targetHeader = res.headers.get("X-Compression-Target");
            const resultHeader = res.headers.get("X-Compression-Result");
            const targetReadable = targetHeader ? formatFileSize(Number(targetHeader)) : "";
            const resultReadable = resultHeader ? formatFileSize(Number(resultHeader)) : "";

            const resultBlob = serverBlob;
            setTargetMessage(
                reached
                    ? `Target result: ${resultReadable} (target ${targetReadable}).`
                    : `Closest achievable result: ${resultReadable} (target ${targetReadable}).`
            );

            setAfterSize(resultBlob.size);
            return resultBlob;
        } catch (error) {
            console.error("Compression failed:", error);
            setTargetMessage("Compression failed. Please try another file.");
            return null;
        }
    };

    return (
        <ToolLayout
            title="Compress PDF"
            description="Optimize and reduce the size of your PDF documents."
            icon={Minimize2}
            color="text-green-500"
            bgColor="bg-green-50"
        >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-6">
                    <FileUploadZone
                        multiple={false}
                        maxFiles={1}
                        label="Select PDF to optimize"
                        description="Upload files up to 50MB"
                    />

                    {files.length > 0 && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 space-y-6 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-4">
                                    Optimization Strategy
                                </label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {COMPRESSION_LEVELS.map((l) => {
                                        const isSelected = !manualTargetActive && level === l.id;
                                        return (
                                        <button
                                            key={l.id}
                                            onClick={() => {
                                                if (manualTargetActive) return;
                                                setLevel(l.id);
                                                setAfterSize(null); // Reset after size when level changes
                                            }}
                                            disabled={manualTargetActive}
                                            className={cn(
                                                "p-5 rounded-2xl border-2 text-left transition-all relative overflow-hidden group",
                                                isSelected
                                                    ? "bg-primary-50 border-primary-500 shadow-lg shadow-primary-500/10"
                                                    : "bg-white border-gray-100 hover:border-primary-200",
                                                manualTargetActive && "opacity-60 cursor-not-allowed hover:border-gray-100"
                                            )}
                                        >
                                            <div className="flex justify-between items-start mb-2">
                                                <p className={cn("font-bold", isSelected ? "text-primary-600" : "text-gray-900")}>
                                                    {l.label}
                                                </p>
                                                {isSelected && <CheckCircle2 className="w-5 h-5 text-primary-500" />}
                                            </div>
                                            <p className="text-xs text-gray-500 mb-2">{l.description}</p>
                                            <span className="inline-block px-2 py-1 rounded-md bg-accent-100 text-accent-700 text-[10px] font-black uppercase">
                                                {l.reduction} Estimated Reduction
                                            </span>
                                        </button>
                                        );
                                    })}
                                </div>
                                {manualTargetActive && (
                                    <p className="mt-2 text-xs text-primary-600">
                                        Target size mode is active. Preset strategy is disabled.
                                    </p>
                                )}
                            </div>

                            <div className="space-y-2">
                                <label className="block text-sm font-bold text-gray-700">
                                    Target Size (KB) - Optional
                                </label>
                                <input
                                    type="number"
                                    min={1}
                                    step={1}
                                    value={targetSizeKb}
                                    onChange={(e) => setTargetSizeKb(e.target.value)}
                                    placeholder="e.g. 300"
                                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary-400"
                                />
                                <p className="text-xs text-gray-500">
                                    Enter target size in KB. We will try to produce the closest file at or below this size.
                                </p>
                            </div>

                            {afterSize !== null && beforeSize !== null && (
                                <div className="space-y-4">
                                    <div className="p-4 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-between">
                                        <div>
                                            <p className="text-xs text-gray-500 mb-1 uppercase tracking-tight font-bold">Original</p>
                                            <p className="text-sm font-black text-gray-400 line-through">{formatFileSize(beforeSize)}</p>
                                        </div>
                                        <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-primary-500 shadow-sm border border-gray-100">
                                            <Minimize2 className="w-5 h-5" />
                                        </div>
                                        <div className="text-right">
                                            <p className="text-xs text-primary-500 mb-1 uppercase tracking-tight font-bold">Optimized</p>
                                            <p className="text-sm font-black text-accent-500">{formatFileSize(afterSize)}</p>
                                        </div>
                                    </div>

                                    <p className="text-xs text-gray-500">
                                        Reduction: {Math.max(0, ((1 - afterSize / beforeSize) * 100)).toFixed(1)}%
                                    </p>

                                    {targetMessage && (
                                        <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 text-slate-700 border border-slate-200">
                                            <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                            <p className="text-[12px] leading-relaxed">{targetMessage}</p>
                                        </div>
                                    )}
                                </div>
                            )}

                            <ProcessButton
                                onProcess={handleCompress}
                                label="Optimize and Download"
                                processingLabel="Analyzing PDF..."
                                outputFilename={`${files[activeIndex]?.name.split('.')[0]}-compressed.pdf`}
                            />
                        </div>
                    )}
                </div>

                <div className="relative">
                    <div className="sticky top-24">
                        <PDFPreview
                            file={files[activeIndex]?.file}
                        />
                    </div>
                </div>
            </div>
        </ToolLayout>
    );
}


