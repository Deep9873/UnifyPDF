"use client";

import { useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { PDFPreview } from "@/components/tools/pdf-preview";
import { useFileStore } from "@/lib/store";
import { parsePageList } from "@/lib/pdf-page-ranges";

export default function RemovePagesPage() {
  const { files, activeIndex } = useFileStore();
  const [range, setRange] = useState("");

  const outputName = useMemo(() => {
    const sourceName = files[activeIndex]?.name || "document.pdf";
    return `${sourceName.replace(/\.pdf$/i, "")}-pages-removed.pdf`;
  }, [files, activeIndex]);

  const handleProcess = async (): Promise<Blob | null> => {
    if (files.length === 0 || !files[activeIndex]) return null;
    try {
      const bytes = await files[activeIndex].file.arrayBuffer();
      const pdf = await PDFDocument.load(bytes);
      const total = pdf.getPageCount();
      const pagesToRemove = parsePageList(range, total);
      if (pagesToRemove.length === 0 || pagesToRemove.length >= total) return null;

      const indexes = pagesToRemove.map((p) => p - 1).sort((a, b) => b - a);
      for (const index of indexes) {
        pdf.removePage(index);
      }

      const out = await pdf.save();
      return new Blob([out.buffer as ArrayBuffer], { type: "application/pdf" });
    } catch (error) {
      console.error("Remove pages failed:", error);
      return null;
    }
  };

  return (
    <ToolLayout
      title="Remove Pages"
      description="Delete selected pages from a PDF and export the cleaned document."
      icon={Trash2}
      color="text-red-600"
      bgColor="bg-red-50"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <FileUploadZone multiple={false} maxFiles={1} label="Drop PDF here" description="Remove unwanted pages quickly" />

          {files.length > 0 && (
            <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
              <label className="block text-sm font-semibold text-gray-700">
                Pages to Remove
                <input
                  value={range}
                  onChange={(e) => setRange(e.target.value)}
                  placeholder="e.g. 2,5-7"
                  className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-400"
                />
              </label>
              <p className="text-xs text-gray-500">Use comma-separated pages and ranges (1-based indexing).</p>
              <ProcessButton
                onProcess={handleProcess}
                label="Remove Pages"
                processingLabel="Removing pages..."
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

