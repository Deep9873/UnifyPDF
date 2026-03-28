"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, Merge, MousePointer2 } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { PDFPreview } from "@/components/tools/pdf-preview";
import { useFileStore } from "@/lib/store";
import { cn, formatFileSize } from "@/lib/utils";

export default function MergePDFPage() {
    const { files, activeIndex, reorderFiles, setActiveIndex } = useFileStore();
    const [draggingIndex, setDraggingIndex] = useState<number | null>(null);

    const handleMerge = async (): Promise<Blob | null> => {
        if (files.length < 2) return null;

        try {
            const mergedPdf = await PDFDocument.create();

            for (const fileItem of files) {
                const arrayBuffer = await fileItem.file.arrayBuffer();
                const pdf = await PDFDocument.load(arrayBuffer);
                const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
                copiedPages.forEach((page) => mergedPdf.addPage(page));
            }

            const mergedPdfBytes = await mergedPdf.save();
            return new Blob([mergedPdfBytes] as any, { type: "application/pdf" });
        } catch (error) {
            console.error("Merge failed:", error);
            return null;
        }
    };

    const moveFile = (from: number, to: number) => {
        if (to < 0 || to >= files.length || from === to) return;
        reorderFiles(from, to);
        setActiveIndex(to);
    };

    return (
        <ToolLayout
            title="Merge PDF"
            description="Combine multiple PDF files into a single document. Drag and reorder files to choose which PDF comes first."
            icon={Merge}
            color="text-red-500"
            bgColor="bg-red-50"
        >
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                <div className="space-y-6">
                    <FileUploadZone
                        multiple
                        label="Drop PDFs here to merge"
                        description="Upload 2 or more PDF files, then drag the cards below to control final merge order"
                    />

                    {files.length > 0 && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 space-y-5 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-xs font-black uppercase tracking-[0.24em] text-gray-400">
                                        Merge Order
                                    </p>
                                    <p className="mt-1 text-sm font-semibold text-gray-900">
                                        The top card becomes the first PDF in the merged output.
                                    </p>
                                </div>
                                <div className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5 text-[11px] font-semibold text-gray-600">
                                    <MousePointer2 className="h-3.5 w-3.5 text-primary-500" />
                                    Drag or use arrows
                                </div>
                            </div>

                            <div className="space-y-2">
                                {files.map((fileItem, index) => (
                                    <div
                                        key={fileItem.id}
                                        draggable
                                        onDragStart={() => {
                                            setDraggingIndex(index);
                                            setActiveIndex(index);
                                        }}
                                        onDragOver={(event) => {
                                            event.preventDefault();
                                            if (draggingIndex === null || draggingIndex === index) return;
                                            moveFile(draggingIndex, index);
                                            setDraggingIndex(index);
                                        }}
                                        onDragEnd={() => setDraggingIndex(null)}
                                        onClick={() => setActiveIndex(index)}
                                        className={cn(
                                            "group flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition-all",
                                            activeIndex === index
                                                ? "border-primary-300 bg-primary-50/60 shadow-sm"
                                                : "border-gray-100 bg-white hover:border-primary-200 hover:bg-gray-50",
                                            draggingIndex === index && "scale-[0.985] opacity-70"
                                        )}
                                    >
                                        <GripVertical className="h-5 w-5 text-gray-400 group-hover:text-primary-500" />

                                        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gray-100 text-sm font-black text-gray-500">
                                            {index + 1}
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-semibold text-gray-900">
                                                {fileItem.name}
                                            </p>
                                            <p className="text-xs text-gray-500">
                                                {formatFileSize(fileItem.size)}
                                                {activeIndex === index ? " - previewing now" : ""}
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={(event) => {
                                                    event.stopPropagation();
                                                    moveFile(index, index - 1);
                                                }}
                                                disabled={index === 0}
                                                className="rounded-xl border border-gray-200 p-2 text-gray-500 transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-600 disabled:cursor-not-allowed disabled:opacity-40"
                                                title="Move up"
                                            >
                                                <ArrowUp className="h-4 w-4" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={(event) => {
                                                    event.stopPropagation();
                                                    moveFile(index, index + 1);
                                                }}
                                                disabled={index === files.length - 1}
                                                className="rounded-xl border border-gray-200 p-2 text-gray-500 transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-600 disabled:cursor-not-allowed disabled:opacity-40"
                                                title="Move down"
                                            >
                                                <ArrowDown className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {files.length >= 2 ? (
                                <ProcessButton
                                    onProcess={handleMerge}
                                    label={`Merge ${files.length} PDFs`}
                                    processingLabel="Merging PDFs..."
                                    outputFilename="merged.pdf"
                                />
                            ) : (
                                <div className="rounded-xl border border-amber-100 bg-amber-50 p-4 text-center">
                                    <p className="text-xs font-bold uppercase tracking-tighter text-amber-600">
                                        Add at least one more PDF to merge
                                    </p>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="relative">
                    <div className="sticky top-24">
                        <PDFPreview file={files[activeIndex]?.file || files[0]?.file} />
                    </div>
                </div>
            </div>
        </ToolLayout>
    );
}
