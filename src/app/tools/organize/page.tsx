"use client";

import { ArrowUpDown, GripVertical, RotateCw, Trash2, ChevronUp, ChevronDown, CheckCircle2, Eye } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { PDFPreview } from "@/components/tools/pdf-preview";
import { useFileStore } from "@/lib/store";
import { PDFDocument, degrees } from "pdf-lib";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

interface PageState {
    originalIndex: number;
    rotation: number;
}

export default function OrganizePage() {
    const { files, activeIndex } = useFileStore();
    const [pages, setPages] = useState<PageState[]>([]);
    const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
    const [previewPage, setPreviewPage] = useState(1);

    useEffect(() => {
        if (files.length === 0 || !files[activeIndex]) {
            setPages([]);
            return;
        }
        (async () => {
            try {
                const ab = await files[activeIndex].file.arrayBuffer();
                const pdf = await PDFDocument.load(ab);
                const count = pdf.getPageCount();
                setPages(Array.from({ length: count }, (_, i) => ({
                    originalIndex: i,
                    rotation: 0
                })));
                setPreviewPage(1);
            } catch (err) {
                console.error("Failed to load PDF for organizing", err);
            }
        })();
    }, [files, activeIndex]);

    const movePage = (from: number, to: number) => {
        const newPages = [...pages];
        const [movedItem] = newPages.splice(from, 1);
        newPages.splice(to, 0, movedItem);
        setPages(newPages);
        setPreviewPage(to + 1); // Follow the moved page
    };

    const rotatePage = (idx: number) => {
        const newPages = [...pages];
        newPages[idx].rotation = (newPages[idx].rotation + 90) % 360;
        setPages(newPages);
    };

    const removePage = (idx: number) => {
        setPages(pages.filter((_, i) => i !== idx));
    };

    const handleDragStart = (e: React.DragEvent, idx: number) => {
        setDraggingIdx(idx);
        e.dataTransfer.effectAllowed = "move";
        setPreviewPage(pages[idx].originalIndex + 1);
    };

    const handleDragOver = (e: React.DragEvent, idx: number) => {
        e.preventDefault();
        if (draggingIdx === null || draggingIdx === idx) return;
        movePage(draggingIdx, idx);
        setDraggingIdx(idx);
    };

    const handleDragEnd = () => {
        setDraggingIdx(null);
    };

    const handleOrganize = async (): Promise<Blob | null> => {
        if (files.length === 0 || pages.length === 0) return null;
        try {
            const ab = await files[activeIndex].file.arrayBuffer();
            const sourcePdf = await PDFDocument.load(ab);
            const newPdf = await PDFDocument.create();

            for (const pageState of pages) {
                const [copiedPage] = await newPdf.copyPages(sourcePdf, [pageState.originalIndex]);
                const existingRotation = copiedPage.getRotation().angle;
                copiedPage.setRotation(degrees(existingRotation + pageState.rotation));
                newPdf.addPage(copiedPage);
            }

            const bytes = await newPdf.save();
            return new Blob([bytes] as any, { type: "application/pdf" });
        } catch (error) {
            console.error("Organize failed:", error);
            return null;
        }
    };

    return (
        <ToolLayout
            title="Organize Pages"
            description="Reorder, rotate, or delete pages. Drag to rearrange the sequence."
            icon={ArrowUpDown}
            color="text-sky-500"
            bgColor="bg-sky-50"
        >
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.2fr] gap-8">
                <div className="space-y-6">
                    <FileUploadZone
                        multiple={false}
                        maxFiles={1}
                        label="Drop your PDF here"
                        description="Drag and drop pages below to reorder"
                    />

                    {files.length > 0 && pages.length > 0 && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 space-y-6">
                            <div className="flex items-center justify-between px-2">
                                <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Current Sequence</span>
                                <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Source Index</span>
                            </div>
                            <div className="grid grid-cols-1 gap-2 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                                {pages.map((p, i) => (
                                    <div
                                        key={`${p.originalIndex}-${i}`}
                                        draggable
                                        onDragStart={(e) => handleDragStart(e, i)}
                                        onDragOver={(e) => handleDragOver(e, i)}
                                        onDragEnd={handleDragEnd}
                                        onMouseEnter={() => setPreviewPage(p.originalIndex + 1)}
                                        className={cn(
                                            "flex items-center gap-3 p-3 rounded-2xl bg-white border transition-all cursor-move group",
                                            draggingIdx === i
                                                ? "border-primary-500 bg-primary-50/50 opacity-50 scale-95"
                                                : "border-gray-100 hover:border-sky-200 shadow-sm"
                                        )}
                                    >
                                        <GripVertical className="w-5 h-5 text-gray-400 shrink-0 group-hover:text-sky-500 transition-colors" />

                                        <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center text-xs font-black text-gray-400 border border-gray-100 shrink-0">
                                            {i + 1}
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs font-bold text-gray-900 truncate">
                                                Page Content View
                                            </p>
                                            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-tight">
                                                Rotated: {p.rotation}°
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-2 pr-2">
                                            <div className="text-[10px] font-black text-gray-300 bg-gray-50 px-2 py-1 rounded-md border border-gray-100">
                                                #{p.originalIndex + 1}
                                            </div>

                                            <button
                                                onClick={(e) => { e.stopPropagation(); rotatePage(i); }}
                                                className="p-2 rounded-xl hover:bg-cyan-50 text-cyan-500 transition-colors"
                                                title="Rotate 90°"
                                            >
                                                <RotateCw className="w-4 h-4" />
                                            </button>

                                            <button
                                                onClick={(e) => { e.stopPropagation(); removePage(i); }}
                                                className="p-2 rounded-xl hover:bg-red-50 text-red-400 hover:text-red-500 transition-colors"
                                                title="Delete Page"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="p-4 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-between">
                                <div className="flex items-center gap-2 text-sky-700">
                                    <CheckCircle2 className="w-4 h-4" />
                                    <span className="text-xs font-bold">{pages.length} Pages in final document</span>
                                </div>
                                <span className="text-[10px] text-gray-400 font-bold uppercase">Drag to reorder</span>
                            </div>

                            <ProcessButton
                                onProcess={handleOrganize}
                                label="Export Organized PDF"
                                processingLabel="Finalizing pages..."
                                outputFilename="organized.pdf"
                            />
                        </div>
                    )}
                </div>

                <div className="relative">
                    <div className="sticky top-24">
                        <PDFPreview
                            file={files[activeIndex]?.file}
                            pageNumber={previewPage}
                        />
                        {files.length > 0 && (
                            <div className="mt-4 flex flex-col items-center gap-2">
                                <div className="flex items-center gap-2 text-[10px] font-black text-gray-400 uppercase tracking-widest bg-gray-50 px-4 py-2 rounded-full border border-gray-100">
                                    <Eye className="w-3 h-3 text-sky-500" />
                                    Viewing Source Page {previewPage}
                                </div>
                                <p className="text-[10px] text-gray-400 text-center max-w-[200px] font-medium leading-relaxed">
                                    Hover over a page item to see its preview. Drag to change its final position.
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </ToolLayout>
    );
}
