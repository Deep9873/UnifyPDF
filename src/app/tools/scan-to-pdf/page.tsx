"use client";

import { useMemo } from "react";
import { Camera } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { useFileStore } from "@/lib/store";

export default function ScanToPdfPage() {
  const { files } = useFileStore();

  const outputName = useMemo(() => {
    if (!files.length) return "scans.pdf";
    const base = files[0].name.replace(/\.[a-zA-Z0-9]+$/, "");
    return `${base}-scanned.pdf`;
  }, [files]);

  const handleProcess = async (): Promise<Blob | null> => {
    if (files.length === 0) return null;
    try {
      const pdf = await PDFDocument.create();

      for (const fileItem of files) {
        const bytes = await fileItem.file.arrayBuffer();
        const name = fileItem.name.toLowerCase();
        const image = name.endsWith(".png")
          ? await pdf.embedPng(new Uint8Array(bytes))
          : await pdf.embedJpg(new Uint8Array(bytes));

        const page = pdf.addPage([image.width, image.height]);
        page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
      }

      const out = await pdf.save();
      return new Blob([out.buffer as ArrayBuffer], { type: "application/pdf" });
    } catch (error) {
      console.error("Scan to PDF failed:", error);
      return null;
    }
  };

  return (
    <ToolLayout
      title="Scan to PDF"
      description="Convert scanned photos or image captures into one clean PDF file."
      icon={Camera}
      color="text-slate-600"
      bgColor="bg-slate-50"
    >
      <div className="space-y-6">
        <FileUploadZone
          accept={{ "image/*": [".jpg", ".jpeg", ".png"] }}
          multiple
          label="Drop scan images here"
          description="Upload camera scans or document photos"
        />
        {files.length > 0 && (
          <ProcessButton
            onProcess={handleProcess}
            label={`Build PDF from ${files.length} scan${files.length > 1 ? "s" : ""}`}
            processingLabel="Building scanned PDF..."
            outputFilename={outputName}
          />
        )}
      </div>
    </ToolLayout>
  );
}

