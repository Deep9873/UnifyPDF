"use client";

import { Merge } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { PDFPreview } from "@/components/tools/pdf-preview";
import { useFileStore } from "@/lib/store";
import { PDFDocument } from "pdf-lib";

export default function MergePDFPage() {
    const { files, activeIndex } = useFileStore();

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

    return (
        <ToolLayout
            title="Merge PDF"
            description="Combine multiple PDF files into a single document. Reorder files by selection priority."
            icon={Merge}
            color="text-red-500"
            bgColor="bg-red-50"
        >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-6">
                    <FileUploadZone
                        multiple={true}
                        label="Drop PDFs here to merge"
                        description="Upload 2 or more PDF files • Active file indicated below"
                    />

                    {files.length > 0 && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 space-y-4 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                            {files.length >= 2 ? (
                                <ProcessButton
                                    onProcess={handleMerge}
                                    label={`Merge ${files.length} PDFs`}
                                    processingLabel="Merging PDFs..."
                                    outputFilename="merged.pdf"
                                />
                            ) : (
                                <div className="p-4 rounded-xl bg-amber-50 border border-amber-100 text-center">
                                    <p className="text-xs font-bold text-amber-600 uppercase tracking-tighter">Add at least one more PDF to merge</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="relative">
                    <div className="sticky top-24">
                        <PDFPreview
                            file={files[activeIndex]?.file || files[0]?.file}
                        />
                    </div>
                </div>
            </div>
        </ToolLayout>
    );
}
