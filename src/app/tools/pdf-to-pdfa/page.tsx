"use client";

import { useMemo } from "react";
import { FileBadge2 } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { PDFPreview } from "@/components/tools/pdf-preview";
import { buildApiUrl } from "@/lib/client/api-base";
import { getApiErrorMessage, normalizeClientError } from "@/lib/client/api-error";
import { fetchWithRetry } from "@/lib/client/fetch-with-retry";
import { useFileStore } from "@/lib/store";

export default function PdfToPdfaPage() {
  const { files, activeIndex } = useFileStore();

  const outputName = useMemo(() => {
    const sourceName = files[activeIndex]?.name || "document.pdf";
    return `${sourceName.replace(/\.pdf$/i, "")}-pdf-a.pdf`;
  }, [files, activeIndex]);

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

      const response = await fetchWithRetry(buildApiUrl("/api/convert/pdf-to-pdfa"), {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!response.ok) {
        const message = await getApiErrorMessage(response, "PDF to PDF/A conversion failed.");
        console.error("PDF to PDF/A failed:", message);
        throw new Error(message);
      }

      return await response.blob();
    } catch (error) {
      console.error("PDF to PDF/A failed:", error);
      throw new Error(normalizeClientError(error, "PDF to PDF/A conversion failed."));
    }
  };

  return (
    <ToolLayout
      title="PDF to PDF/A"
      description="Convert standard PDFs to PDF/A archival format for long-term compliance."
      icon={FileBadge2}
      color="text-blue-700"
      bgColor="bg-blue-50"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <FileUploadZone
            multiple={true}
            maxFiles={20}
            label="Drop PDF here"
            description="Archive-ready conversion for retention and compliance"
          />
          {files.length > 0 && (
            <div className="rounded-2xl border border-gray-200 bg-white p-5">
              <ProcessButton
                onProcess={handleConvert}
                label="Convert to PDF/A"
                processingLabel="Creating archival PDF..."
                outputFilename={outputName}
                enableBulkProcessing
              />
            </div>
          )}
        </div>

        <div className="sticky top-24">
          <PDFPreview file={files[activeIndex]?.file} />
        </div>
      </div>
    </ToolLayout>
  );
}


