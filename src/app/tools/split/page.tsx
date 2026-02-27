"use client";

import { useState } from "react";
import { Split, Info } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { PDFPreview } from "@/components/tools/pdf-preview";
import { useFileStore } from "@/lib/store";
import { PDFDocument } from "pdf-lib";
import JSZip from "jszip";
import { cn } from "@/lib/utils";

export default function SplitPDFPage() {
    const { files, activeIndex } = useFileStore();
    const [splitMode, setSplitMode] = useState<"all" | "range">("all");
    const [rangeFrom, setRangeFrom] = useState(1);
    const [rangeTo, setRangeTo] = useState(1);

    const handleSplit = async (): Promise<Blob | null> => {
        if (files.length === 0) return null;
        try {
            const file = files[activeIndex].file;
            const arrayBuffer = await file.arrayBuffer();
            const pdfData = await PDFDocument.load(arrayBuffer);
            const totalPages = pdfData.getPageCount();

            if (splitMode === "range") {
                const newPdf = await PDFDocument.create();
                const start = Math.max(0, rangeFrom - 1);
                const end = Math.min(totalPages, rangeTo);

                if (start >= end) throw new Error("Invalid range");

                const indices = Array.from({ length: end - start }, (_, i) => start + i);
                const pages = await newPdf.copyPages(pdfData, indices);
                pages.forEach((p) => newPdf.addPage(p));
                const bytes = await newPdf.save();
                const out = new Uint8Array(bytes);
                return new Blob([out], { type: "application/pdf" });
            }

            // Extract All Pages - Creating a ZIP
            const zip = new JSZip();
            const baseName = file.name.split('.')[0];

            for (let i = 0; i < totalPages; i++) {
                const singlePagePdf = await PDFDocument.create();
                const [copiedPage] = await singlePagePdf.copyPages(pdfData, [i]);
                singlePagePdf.addPage(copiedPage);
                const bytes = await singlePagePdf.save();
                zip.file(`${baseName}-page-${i + 1}.pdf`, bytes);
            }

            const zipBlob = await zip.generateAsync({ type: "blob" });
            return zipBlob;
        } catch (error) {
            console.error("Split failed:", error);
            return null;
        }
    };

    return (
        <ToolLayout
            title="Split PDF"
            description="Extract pages or split a PDF into multiple separate documents."
            icon={Split}
            color="text-orange-500"
            bgColor="bg-orange-50"
        >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-6">
                    <FileUploadZone
                        multiple={false}
                        maxFiles={1}
                        label="Drop your PDF here"
                        description="Upload a PDF file to split"
                    />

                    {files.length > 0 && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 space-y-6 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                            <div className="space-y-4">
                                <label className="block text-sm font-bold text-gray-700">
                                    Split Configuration
                                </label>
                                <div className="flex items-center gap-3">
                                    <button
                                        onClick={() => setSplitMode("all")}
                                        className={cn(
                                            "flex-1 py-3 rounded-xl text-sm font-medium border transition-all",
                                            splitMode === "all"
                                                ? "bg-primary-50 border-primary-500 text-primary-600"
                                                : "border-gray-100 text-gray-500"
                                        )}
                                    >
                                        Extract All Pages
                                    </button>
                                    <button
                                        onClick={() => setSplitMode("range")}
                                        className={cn(
                                            "flex-1 py-3 rounded-xl text-sm font-medium border transition-all",
                                            splitMode === "range"
                                                ? "bg-primary-50 border-primary-500 text-primary-600"
                                                : "border-gray-100 text-gray-500"
                                        )}
                                    >
                                        Custom Range
                                    </button>
                                </div>

                                {splitMode === "range" ? (
                                    <div className="flex items-center gap-4 animate-in fade-in slide-in-from-top-2">
                                        <div className="flex-1">
                                            <label className="block text-[10px] uppercase font-bold text-gray-400 mb-1">
                                                From
                                            </label>
                                            <input
                                                type="number"
                                                min={1}
                                                value={rangeFrom}
                                                onChange={(e) => setRangeFrom(Number(e.target.value))}
                                                className="w-full px-4 py-2.5 rounded-xl border border-gray-100 bg-gray-50 text-sm outline-none focus:ring-2 focus:ring-primary-500"
                                            />
                                        </div>
                                        <div className="flex-1">
                                            <label className="block text-[10px] uppercase font-bold text-gray-400 mb-1">
                                                To
                                            </label>
                                            <input
                                                type="number"
                                                min={1}
                                                value={rangeTo}
                                                onChange={(e) => setRangeTo(Number(e.target.value))}
                                                className="w-full px-4 py-2.5 rounded-xl border border-gray-100 bg-gray-50 text-sm outline-none focus:ring-2 focus:ring-primary-500"
                                            />
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex items-start gap-3 p-3 rounded-xl bg-blue-50 text-blue-700 border border-blue-100">
                                        <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                        <p className="text-[11px] leading-relaxed">
                                            Every page of this PDF will be extracted into a separate document and bundled into a .ZIP file for easy download.
                                        </p>
                                    </div>
                                )}
                            </div>

                            <ProcessButton
                                onProcess={handleSplit}
                                label={splitMode === "all" ? "Extract into ZIP" : "Split PDF"}
                                processingLabel="Processing..."
                                outputFilename={splitMode === "all" ? `${files[activeIndex].name.split('.')[0]}-pages.zip` : "split.pdf"}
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
