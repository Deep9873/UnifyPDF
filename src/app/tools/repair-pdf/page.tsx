"use client";

import { useMemo } from "react";
import { Wrench } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { PDFPreview } from "@/components/tools/pdf-preview";
import { useFileStore } from "@/lib/store";

export default function RepairPdfPage() {
  const { files, activeIndex } = useFileStore();

  const outputName = useMemo(() => {
    const sourceName = files[activeIndex]?.name || "document.pdf";
    return `${sourceName.replace(/\.pdf$/i, "")}-repaired.pdf`;
  }, [files, activeIndex]);

  const handleRepair = async (): Promise<Blob | null> => {
    if (files.length === 0 || !files[activeIndex]) return null;
    try {
      const inputBytes = await files[activeIndex].file.arrayBuffer();
      const source = await PDFDocument.load(inputBytes, { ignoreEncryption: true });

      const repaired = await PDFDocument.create();
      const pages = await repaired.copyPages(source, source.getPageIndices());
      for (const page of pages) {
        repaired.addPage(page);
      }

      repaired.setProducer("UnifyPDF");
      repaired.setModificationDate(new Date());

      const out = await repaired.save({
        useObjectStreams: false,
        addDefaultPage: false,
      });

      return new Blob([out.buffer as ArrayBuffer], { type: "application/pdf" });
    } catch (error) {
      console.error("Repair PDF failed:", error);
      return null;
    }
  };

  return (
    <ToolLayout
      title="Repair PDF"
      description="Rebuild PDF structure and rewrite pages for stronger compatibility across viewers."
      icon={Wrench}
      color="text-emerald-600"
      bgColor="bg-emerald-50"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <FileUploadZone
            multiple={false}
            maxFiles={1}
            label="Drop PDF here"
            description="Best for damaged exports and compatibility issues"
          />

          {files.length > 0 && (
            <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5">
              <p className="text-sm text-gray-700">
                Repair mode rebuilds the document from extracted pages and writes a fresh output file.
              </p>
              <ProcessButton
                onProcess={handleRepair}
                label="Repair PDF"
                processingLabel="Repairing document..."
                outputFilename={outputName}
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
