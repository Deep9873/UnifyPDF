"use client";

import { useMemo, useState } from "react";
import { Scale } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { useFileStore } from "@/lib/store";

declare global {
  interface Window {
    pdfjsLib?: any;
  }
}

async function ensurePdfJs(): Promise<any> {
  if (window.pdfjsLib) return window.pdfjsLib;
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Unable to load PDF comparison engine."));
    document.head.appendChild(script);
  });
  if (!window.pdfjsLib) throw new Error("PDF comparison engine is unavailable.");
  window.pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  return window.pdfjsLib;
}

async function extractPdfText(file: File): Promise<{ pages: number; text: string }> {
  const pdfjsLib = await ensurePdfJs();
  const bytes = await file.arrayBuffer();
  const task = pdfjsLib.getDocument({ data: bytes });
  const pdf = await task.promise;

  const texts: string[] = [];
  for (let i = 1; i <= pdf.numPages; i += 1) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const line = (content.items as Array<any>).map((it) => String(it.str || "")).join(" ");
    texts.push(line);
  }

  return { pages: pdf.numPages, text: texts.join("\n") };
}

function simpleSimilarity(a: string, b: string): number {
  const tokensA = new Set(a.toLowerCase().split(/\s+/).filter(Boolean));
  const tokensB = new Set(b.toLowerCase().split(/\s+/).filter(Boolean));
  if (tokensA.size === 0 && tokensB.size === 0) return 100;
  let intersection = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) intersection += 1;
  }
  const union = new Set([...tokensA, ...tokensB]).size;
  return union === 0 ? 0 : Number(((intersection / union) * 100).toFixed(2));
}

export default function ComparePdfPage() {
  const { files } = useFileStore();
  const [summary, setSummary] = useState<string>("Upload two PDFs to generate a comparison report.");

  const outputName = useMemo(() => {
    if (files.length < 2) return "pdf-comparison-report.txt";
    const a = files[0].name.replace(/\.pdf$/i, "");
    const b = files[1].name.replace(/\.pdf$/i, "");
    return `${a}-vs-${b}-report.txt`;
  }, [files]);

  const handleCompare = async (): Promise<Blob | null> => {
    if (files.length < 2) return null;
    try {
      const [left, right] = await Promise.all([
        extractPdfText(files[0].file),
        extractPdfText(files[1].file),
      ]);

      const leftChars = left.text.length;
      const rightChars = right.text.length;
      const leftWords = left.text.split(/\s+/).filter(Boolean).length;
      const rightWords = right.text.split(/\s+/).filter(Boolean).length;
      const similarity = simpleSimilarity(left.text, right.text);
      const pageDiff = Math.abs(left.pages - right.pages);

      const report = [
        "UnifyPDF - Compare PDF Report",
        `Generated: ${new Date().toISOString()}`,
        "",
        `File A: ${files[0].name}`,
        `File B: ${files[1].name}`,
        "",
        `Pages A: ${left.pages}`,
        `Pages B: ${right.pages}`,
        `Page Difference: ${pageDiff}`,
        "",
        `Characters A: ${leftChars}`,
        `Characters B: ${rightChars}`,
        `Words A: ${leftWords}`,
        `Words B: ${rightWords}`,
        "",
        `Text Similarity: ${similarity}%`,
        "",
        "Note:",
        "This report compares extracted text and document-level structure.",
        "For pixel-perfect legal diff workflows, pair this with manual review.",
      ].join("\n");

      setSummary(`Similarity ${similarity}% - Pages ${left.pages} vs ${right.pages}`);
      return new Blob([report], { type: "text/plain;charset=utf-8" });
    } catch (error) {
      console.error("Compare PDF failed:", error);
      setSummary("Comparison failed. Please try another PDF pair.");
      return null;
    }
  };

  return (
    <ToolLayout
      title="Compare PDF"
      description="Compare two PDFs and generate a structured report of page and text differences."
      icon={Scale}
      color="text-blue-700"
      bgColor="bg-blue-50"
    >
      <div className="space-y-6">
        <FileUploadZone
          multiple
          maxFiles={2}
          label="Drop two PDF files"
          description="Upload exactly two PDFs for comparison"
        />

        <div className="rounded-2xl border border-gray-200 bg-white p-4 text-sm text-gray-700">
          {summary}
        </div>

        {files.length >= 2 && (
          <ProcessButton
            onProcess={handleCompare}
            label="Generate Comparison Report"
            processingLabel="Comparing documents..."
            outputFilename={outputName}
          />
        )}
      </div>
    </ToolLayout>
  );
}


