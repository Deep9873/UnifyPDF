"use client";

import { Presentation, CheckCircle2 } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { buildApiUrl } from "@/lib/client/api-base";
import { getApiErrorMessage, normalizeClientError } from "@/lib/client/api-error";
import { fetchWithRetry } from "@/lib/client/fetch-with-retry";
import { useFileStore } from "@/lib/store";

export default function PptToPdfPage() {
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

            const response = await fetchWithRetry(buildApiUrl("/api/convert/ppt-to-pdf"), {
                method: "POST",
                body: formData,
                credentials: "include",
            });

            if (!response.ok) {
                const message = await getApiErrorMessage(response, "PowerPoint to PDF conversion failed.");
                console.error("PPT conversion failed:", message);
                throw new Error(message);
            }

            return await response.blob();
        } catch (error) {
            console.error("PPT conversion failed:", error);
            throw new Error(normalizeClientError(error, "PowerPoint to PDF conversion failed."));
        }
    };

    return (
        <ToolLayout
            title="PowerPoint to PDF"
            description="Convert your presentations into high-fidelity PDF documents with server-side rendering."
            icon={Presentation}
            color="text-pink-500"
            bgColor="bg-pink-50"
        >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-6">
                    <FileUploadZone
                        multiple={true}
                        maxFiles={20}
                        accept={{
                            "application/vnd.openxmlformats-officedocument.presentationml.presentation": [".pptx"],
                            "application/vnd.ms-powerpoint": [".ppt"],
                        }}
                        label="Drop .ppt or .pptx here"
                        description="High-fidelity conversion for presentations"
                    />

                    {files.length > 0 && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 space-y-6 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                            <ProcessButton
                                onProcess={handleConvert}
                                label="Convert to PDF"
                                processingLabel="Rendering slides..."
                                outputFilename={`${files[activeIndex]?.name.split('.')[0]}.pdf`}
                                enableBulkProcessing
                            />
                        </div>
                    )}
                </div>

                <div className="relative">
                    <div className="sticky top-24 rounded-2xl border-4 border-dashed border-gray-100 p-12 text-center space-y-4">
                        <div className="w-16 h-16 rounded-full bg-pink-50 flex items-center justify-center mx-auto">
                            <Presentation className="w-8 h-8 text-pink-500" />
                        </div>
                        <h3 className="text-sm font-bold text-gray-900 uppercase tracking-tight">Presentation Ready</h3>
                        <p className="text-xs text-gray-500 leading-relaxed max-w-[240px] mx-auto font-medium">
                            Slides are rendered for accurate visual output and consistent PDF quality.
                        </p>

                        {files.length > 0 && (
                            <div className="pt-4 flex items-center justify-center gap-2 text-[10px] font-black text-green-500 uppercase">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Ready for Conversion
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </ToolLayout>
    );
}


