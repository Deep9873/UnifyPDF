"use client";

import { useState } from "react";
import { Hash, Eye } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { PDFPreview } from "@/components/tools/pdf-preview";
import { useFileStore } from "@/lib/store";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { cn } from "@/lib/utils";

const POSITIONS = [
    { id: "bottom-center", label: "Bottom Center" },
    { id: "bottom-right", label: "Bottom Right" },
    { id: "top-center", label: "Top Center" },
    { id: "top-right", label: "Top Right" },
];

export default function PageNumbersPage() {
    const { files, activeIndex } = useFileStore();
    const [position, setPosition] = useState("bottom-center");
    const [startFrom, setStartFrom] = useState(1);

    const handleCustomDraw = (ctx: CanvasRenderingContext2D, width: number, height: number, pageIndex: number) => {
        const text = `${pageIndex + startFrom}`;
        ctx.font = "bold 12px Inter, sans-serif";
        ctx.fillStyle = "#3b82f6";
        const textWidth = ctx.measureText(text).width;

        let x = 0, y = 0;
        const margin = 20;

        switch (position) {
            case "bottom-center": x = (width - textWidth) / 2; y = height - margin; break;
            case "bottom-right": x = width - textWidth - margin; y = height - margin; break;
            case "top-center": x = (width - textWidth) / 2; y = margin + 12; break;
            case "top-right": x = width - textWidth - margin; y = margin + 12; break;
        }

        ctx.fillText(text, x, y);
    };

    const handleAddPageNumbers = async (): Promise<Blob | null> => {
        if (files.length === 0 || !files[activeIndex]) return null;
        try {
            const arrayBuffer = await files[activeIndex].file.arrayBuffer();
            const pdf = await PDFDocument.load(arrayBuffer);
            const font = await pdf.embedFont(StandardFonts.Helvetica);
            const pages = pdf.getPages();

            pages.forEach((page, index) => {
                const { width, height } = page.getSize();
                const pageNum = `${index + startFrom}`;
                const textWidth = font.widthOfTextAtSize(pageNum, 11);

                let x = 0, y = 0;
                switch (position) {
                    case "bottom-center": x = (width - textWidth) / 2; y = 30; break;
                    case "bottom-right": x = width - textWidth - 40; y = 30; break;
                    case "top-center": x = (width - textWidth) / 2; y = height - 40; break;
                    case "top-right": x = width - textWidth - 40; y = height - 40; break;
                }

                page.drawText(pageNum, {
                    x, y, size: 11, font, color: rgb(0.3, 0.3, 0.3),
                });
            });

            const bytes = await pdf.save();
            return new Blob([bytes] as any, { type: "application/pdf" });
        } catch (error) {
            console.error("Page numbers failed:", error);
            return null;
        }
    };

    return (
        <ToolLayout
            title="Add Page Numbers"
            description="Add page numbers to every page of your PDF with live positioning preview."
            icon={Hash}
            color="text-violet-500"
            bgColor="bg-violet-50"
        >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-6">
                    <FileUploadZone
                        multiple={true}
                        label="Drop PDF files here"
                        description="Select the PDF you want to number"
                    />

                    {files.length > 0 && files[activeIndex]?.file.type === "application/pdf" && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 space-y-6 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-[10px] uppercase font-black tracking-widest text-gray-400 mb-3">Positioning</label>
                                    <div className="grid grid-cols-2 gap-2">
                                        {POSITIONS.map((p) => (
                                            <button
                                                key={p.id}
                                                onClick={() => setPosition(p.id)}
                                                className={cn(
                                                    "py-2.5 rounded-xl text-xs font-bold border transition-all",
                                                    position === p.id
                                                        ? "bg-violet-50 border-violet-300 text-violet-600 shadow-sm"
                                                        : "border-gray-100 text-gray-500 hover:border-violet-200 bg-gray-50/50"
                                                )}
                                            >
                                                {p.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-[10px] uppercase font-black tracking-widest text-gray-400 mb-2">Sequence starts from</label>
                                    <input
                                        type="number"
                                        min={1}
                                        value={startFrom}
                                        onChange={(e) => setStartFrom(Number(e.target.value))}
                                        className="w-full px-4 py-2.5 rounded-xl border border-gray-100 bg-gray-50/50 text-sm font-bold focus:ring-2 focus:ring-violet-500 outline-none transition-all"
                                    />
                                </div>
                            </div>

                            <ProcessButton
                                onProcess={handleAddPageNumbers}
                                label="Generate Numbered PDF"
                                processingLabel="Stamping pages..."
                                outputFilename={`${files[activeIndex]?.name.split('.')[0]}_numbered.pdf`}
                            />
                        </div>
                    )}

                    {files.length > 0 && files[activeIndex]?.file.type !== "application/pdf" && (
                        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-100 text-center">
                            <p className="text-xs font-bold text-amber-600 uppercase tracking-tighter">Please select a PDF file to add page numbers.</p>
                        </div>
                    )}
                </div>

                <div className="relative">
                    <div className="sticky top-24">
                        <PDFPreview
                            file={files[activeIndex]?.file.type === "application/pdf" ? files[activeIndex]?.file : null}
                            customDraw={handleCustomDraw}
                        />
                        {files.length > 0 && files[activeIndex]?.file.type === "application/pdf" && (
                            <div className="mt-4 flex items-center justify-center gap-2 text-[10px] font-bold text-gray-400 uppercase">
                                <Eye className="w-3 h-3 text-violet-500" />
                                Live placement preview
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </ToolLayout>
    );
}
