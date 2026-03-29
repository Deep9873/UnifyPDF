"use client";

import { FileSpreadsheet } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { buildApiUrl } from "@/lib/client/api-base";
import { getApiErrorMessage, normalizeClientError } from "@/lib/client/api-error";
import { fetchWithRetry } from "@/lib/client/fetch-with-retry";
import { useFileStore } from "@/lib/store";

export default function ExcelToPdfPage() {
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

            const response = await fetchWithRetry(buildApiUrl("/api/convert/excel-to-pdf"), {
                method: "POST",
                body: formData,
                credentials: "include",
            });

            if (!response.ok) {
                const message = await getApiErrorMessage(response, "Excel to PDF conversion failed.");
                console.error("Excel to PDF failed:", message);
                throw new Error(message);
            }

            return await response.blob();
        } catch (error) {
            console.error("Excel to PDF failed:", error);
            throw new Error(normalizeClientError(error, "Excel to PDF conversion failed."));
        }
    };

    return (
        <ToolLayout
            title="Excel to PDF"
            description="Convert spreadsheets to clean, organized PDF tables automatically."
            icon={FileSpreadsheet}
            color="text-emerald-500"
            bgColor="bg-emerald-50"
        >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-6">
                    <FileUploadZone
                        accept={{
                            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
                            "application/vnd.ms-excel": [".xls"],
                            "application/vnd.oasis.opendocument.spreadsheet": [".ods"]
                        }}
                        multiple={true}
                        maxFiles={20}
                        label="Drop Excel file here"
                        description="Server-side LibreOffice conversion for faithful spreadsheet layout"
                    />

                    {files.length > 0 && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 space-y-6 p-6 rounded-2xl bg-white border border-gray-100 shadow-sm">
                            <ProcessButton
                                onProcess={handleConvert}
                                label="Convert to PDF"
                                processingLabel="Generating spreadsheet..."
                                outputFilename={`${files[activeIndex]?.name.split('.')[0]}.pdf`}
                                enableBulkProcessing
                            />
                        </div>
                    )}
                </div>

                <div className="relative">
                    <div className="sticky top-24">
                        <div className="rounded-2xl border border-gray-100 bg-white p-12 text-center space-y-4">
                            <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mx-auto">
                                <FileSpreadsheet className="w-8 h-8 text-emerald-500" />
                            </div>
                            <h3 className="text-sm font-bold text-gray-900">Excel Preview Mode</h3>
                            <p className="text-xs text-gray-500 leading-relaxed">
                                Spreadsheets are rendered server-side with LibreOffice for better fidelity and layout consistency.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </ToolLayout>
    );
}
