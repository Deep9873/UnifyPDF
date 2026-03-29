"use client";

import { FileType } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { PDFPreview } from "@/components/tools/pdf-preview";
import { buildApiUrl } from "@/lib/client/api-base";
import { getApiErrorMessage, normalizeClientError } from "@/lib/client/api-error";
import { fetchWithRetry } from "@/lib/client/fetch-with-retry";
import { useFileStore } from "@/lib/store";

export default function PdfToWordPage() {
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

            const response = await fetchWithRetry(buildApiUrl("/api/convert/pdf-to-word"), {
                method: "POST",
                body: formData,
                credentials: "include",
            });

            if (!response.ok) {
                const message = await getApiErrorMessage(
                    response,
                    "Conversion failed. Please try again."
                );
                console.error("PDF to Word failed:", message);
                throw new Error(message);
            }

            return await response.blob();
        } catch (error) {
            console.error("PDF to Word failed:", error);
            throw new Error(normalizeClientError(error, "PDF to Word conversion failed."));
        }
    };

    return (
        <ToolLayout
            title="PDF to Word"
            description="Convert PDF documents to editable Word format with accurate layout preservation."
            icon={FileType}
            color="text-blue-500"
            bgColor="bg-blue-50"
        >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-6">
                    <FileUploadZone
                        multiple={true}
                        maxFiles={20}
                        label="Drop your PDF here"
                        description="Layout-preserving extraction"
                    />

                    {files.length > 0 && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                            <ProcessButton
                                onProcess={handleConvert}
                                label="Convert to Word"
                                processingLabel="Converting document..."
                                outputFilename={`${files[activeIndex]?.name.split('.')[0]}.docx`}
                                enableBulkProcessing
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


