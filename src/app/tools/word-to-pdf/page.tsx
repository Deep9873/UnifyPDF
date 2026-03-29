"use client";

import { FileText } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { buildApiUrl } from "@/lib/client/api-base";
import { fetchWithRetry } from "@/lib/client/fetch-with-retry";
import { useFileStore } from "@/lib/store";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

function sanitizeWinAnsiText(input: string): string {
    return input
        .replace(/\r/g, "")
        .replace(/[^\u0009\u000A\u000D\u0020-\u00FF]/g, " ");
}

async function buildClientTextPdf(file: File, ext: string): Promise<Blob | null> {
    if (ext !== ".txt" && ext !== ".rtf") return null;

    const text = await file.text();
    const normalized = sanitizeWinAnsiText(text).trim();
    if (!normalized) return null;

    const pdf = await PDFDocument.create();
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const fontSize = 11;
    const margin = 50;
    const lineHeight = fontSize * 1.45;
    const maxChars = 110;
    let page = pdf.addPage();
    let { height } = page.getSize();
    let y = height - margin;

    for (const rawLine of normalized.split("\n")) {
        const line = rawLine.trimEnd();
        if (!line) {
            y -= lineHeight;
            if (y < margin) {
                page = pdf.addPage();
                height = page.getSize().height;
                y = height - margin;
            }
            continue;
        }

        for (let i = 0; i < line.length; i += maxChars) {
            const chunk = line.slice(i, i + maxChars);
            if (y < margin) {
                page = pdf.addPage();
                height = page.getSize().height;
                y = height - margin;
            }
            page.drawText(chunk, {
                x: margin,
                y,
                size: fontSize,
                font,
                color: rgb(0.1, 0.1, 0.1),
            });
            y -= lineHeight;
        }
    }

    const bytes = await pdf.save();
    return new Blob([bytes] as BlobPart[], { type: "application/pdf" });
}

export default function WordToPdfPage() {
    const { files, activeIndex } = useFileStore();

    const handleConvert = async (options?: {
        priority?: boolean;
        fileOverride?: { file: File; name: string; size: number };
    }): Promise<Blob | null> => {
        const sourceFile = options?.fileOverride?.file || files[activeIndex]?.file;
        if (!sourceFile) return null;
        try {
            const ext = sourceFile.name.slice(sourceFile.name.lastIndexOf(".")).toLowerCase();
            const clientBlob = await buildClientTextPdf(sourceFile, ext);
            if (clientBlob) {
                return clientBlob;
            }

            const formData = new FormData();
            formData.append("file", sourceFile);
            formData.append("priorityProcessing", options?.priority ? "1" : "0");

            const res = await fetchWithRetry(buildApiUrl("/api/convert/word-to-pdf"), {
                method: "POST",
                body: formData,
                credentials: "include",
            });

            if (!res.ok) {
                const raw = await res.text().catch(() => "");
                let errorMessage = "Word to PDF conversion failed";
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

            return await res.blob();
        } catch (error) {
            console.error("Word to PDF failed:", error);
            return null;
        }
    };

    return (
        <ToolLayout
            title="Word to PDF"
            description="Convert DOCX and TXT files to high-quality PDF documents accurately."
            icon={FileText}
            color="text-indigo-500"
            bgColor="bg-indigo-50"
        >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-6">
                    <FileUploadZone
                        accept={{
                            "application/msword": [".doc"],
                            "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
                            "text/plain": [".txt"],
                            "application/rtf": [".rtf"],
                            "application/vnd.oasis.opendocument.text": [".odt"],
                        }}
                        multiple={true}
                        maxFiles={20}
                        label="Drop Word/Text file here"
                        description="Supports .doc, .docx, .txt, .rtf, .odt - text and RTF files convert instantly in browser"
                    />

                    {files.length > 0 && (
                        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                            <ProcessButton
                                onProcess={handleConvert}
                                label="Convert to PDF"
                                processingLabel="Analyzing document..."
                                outputFilename={`${files[activeIndex]?.name.split('.')[0]}.pdf`}
                                enableBulkProcessing
                            />
                        </div>
                    )}
                </div>

                <div className="relative">
                    <div className="sticky top-24">
                        <div className="rounded-2xl border border-gray-100 bg-white p-12 text-center space-y-4 shadow-sm">
                            <div className="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center mx-auto">
                                <FileText className="w-8 h-8 text-indigo-500" />
                            </div>
                            <h3 className="text-sm font-bold text-gray-900">Word Preview Mode</h3>
                            <p className="text-xs text-gray-500 leading-relaxed max-w-[200px] mx-auto">
                                Word documents will be analyzed and converted to high-fidelity PDF layouts.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </ToolLayout>
    );
}


