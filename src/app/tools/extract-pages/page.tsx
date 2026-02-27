"use client";

import { useMemo, useState } from "react";
import { Scissors } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { PDFPreview } from "@/components/tools/pdf-preview";
import { useFileStore } from "@/lib/store";
import { parsePageList } from "@/lib/pdf-page-ranges";

export default function ExtractPagesPage() {
  const { files, activeIndex } = useFileStore();
  const [range, setRange] = useState("");

  const outputName = useMemo(() => {
    const sourceName = files[activeIndex]?.name || "document.pdf";
    return `${sourceName.replace(/\.pdf$/i, "")}-extracted.pdf`;
  }, [files, activeIndex]);

  const handleProcess = async (): Promise<Blob | null> => {
    if (files.length === 0 || !files[activeIndex]) return null;
    try {
      const bytes = await files[activeIndex].file.arrayBuffer();
      const source = await PDFDocument.load(bytes);
      const total = source.getPageCount();
      const pagesToExtract = parsePageList(range, total);
      if (pagesToExtract.length === 0) return null;

      const target = await PDFDocument.create();
      const copied = await target.copyPages(source, pagesToExtract.map((p) => p - 1));
      copied.forEach((page) => target.addPage(page));

      const out = await target.save();
      return new Blob([out.buffer as ArrayBuffer], { type: "application/pdf" });
    } catch (error) {
      console.error("Extract pages failed:", error);
      return null;
    }
  };

  return (
    <ToolLayout
      title="Extract Pages"
      description="Extract selected pages from a PDF and download as a new document."
      icon={Scissors}
      color="text-orange-600"
      bgColor="bg-orange-50"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <FileUploadZone multiple={false} maxFiles={1} label="Drop PDF here" description="Extract exact pages or ranges" />

          {files.length > 0 && (
            <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
              <label className="block text-sm font-semibold text-gray-700">
                Pages to Extract
                <input
                  value={range}
                  onChange={(e) => setRange(e.target.value)}
                  placeholder="e.g. 1,3-5"
                  className="mt-1 w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-400"
                />
              </label>
              <p className="text-xs text-gray-500">Use comma-separated pages and ranges (1-based indexing).</p>
              <ProcessButton
                onProcess={handleProcess}
                label="Extract Pages"
                processingLabel="Extracting pages..."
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

