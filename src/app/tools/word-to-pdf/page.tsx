"use client";

import { FileText } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { buildApiUrl } from "@/lib/client/api-base";
import { fetchWithRetry } from "@/lib/client/fetch-with-retry";
import { useFileStore } from "@/lib/store";

export default function WordToPdfPage() {
    const { files, activeIndex } = useFileStore();

    const handleConvert = async (options?: {
        priority?: boolean;
        fileOverride?: { file: File; name: string; size: number };
    }): Promise<Blob | null> => {
        const sourceFile = options?.fileOverride?.file || files[activeIndex]?.file;
        if (!sourceFile) return null;
        try {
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
            throw error instanceof Error ? error : new Error("Word to PDF conversion failed.");
        }
    };

    return (
        <ToolLayout
            title="Word to PDF"
            description="Convert DOC, DOCX, TXT, RTF, and ODT files to high-quality PDF documents with server-side rendering."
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
                        description="Supports .doc, .docx, .txt, .rtf, and .odt with server-side conversion"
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


