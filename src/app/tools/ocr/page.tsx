"use client";

import { useState, useEffect } from "react";
import { FileText, Copy, Check, Loader2, Search } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { useFileStore } from "@/lib/store";
import { getPdfJs } from "@/lib/pdf-loader";

// Load Tesseract via CDN to bypass Webpack build errors with npm package
async function getTesseract() {
    if (typeof window === "undefined") return null;

    let Tesseract = (window as any).Tesseract;
    if (!Tesseract) {
        const script = document.createElement("script");
        script.src = "https://unpkg.com/tesseract.js@v5.1.0/dist/tesseract.min.js";
        script.async = true;
        document.head.appendChild(script);
        await new Promise((resolve, reject) => {
            script.onload = resolve;
            script.onerror = reject;
        });
        Tesseract = (window as any).Tesseract;
    }
    return Tesseract;
}

export default function OCRPage() {
    const { files, activeIndex } = useFileStore();
    const [extractedText, setExtractedText] = useState<string>("");
    const [isProcessing, setIsProcessing] = useState(false);
    const [progress, setProgress] = useState(0);
    const [copied, setCopied] = useState(false);

    const handleOCR = async (): Promise<Blob | null> => {
        if (files.length === 0 || !files[activeIndex]) return null;

        setIsProcessing(true);
        setExtractedText("");
        setProgress(0);

        let worker: any = null;
        try {
            const Tesseract = await getTesseract();
            if (!Tesseract) throw new Error("Failed to load Tesseract");

            const file = files[activeIndex].file;
            const arrayBuffer = await file.arrayBuffer();
            const pdfjsLib = await getPdfJs();
            if (!pdfjsLib) return null;

            // In Tesseract.js v5, createWorker is async and takes (langs, oem, config)
            worker = await Tesseract.createWorker("eng", 1, {
                logger: (m: any) => {
                    if (m.status === "recognizing text") {
                        // We use local page-based progress, but can log here for debugging
                        console.log(m.status, m.progress);
                    }
                },
            });

            const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
            const pdf = await loadingTask.promise;
            const numPages = pdf.numPages;
            let fullText = "";

            for (let i = 1; i <= numPages; i++) {
                const page = await pdf.getPage(i);
                const viewport = page.getViewport({ scale: 2 });
                const canvas = document.createElement("canvas");
                const context = canvas.getContext("2d");
                if (!context) continue;

                canvas.height = viewport.height;
                canvas.width = viewport.width;

                await page.render({ canvasContext: context, viewport }).promise;

                const { data: { text } } = await worker.recognize(canvas);

                const pageHeader = `--- Page ${i} ---\n`;
                fullText += pageHeader + text + "\n\n";
                setExtractedText((prev) => prev + pageHeader + text + "\n\n");
                setProgress(Math.round((i / numPages) * 100));
            }

            await worker.terminate();
            setIsProcessing(false);

            return new Blob([fullText], { type: "text/plain" });
        } catch (error) {
            console.error("OCR failed:", error);
            if (worker) {
                try {
                    await worker.terminate();
                } catch (e) { }
            }
            setIsProcessing(false);
            alert("Error: Script loading failed. Please check your internet connection.");
            return null;
        }
    };

    const copyToClipboard = () => {
        navigator.clipboard.writeText(extractedText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <ToolLayout
            title="OCR PDF"
            description="Convert scanned PDFs into searchable and copyable text using advanced AI character recognition."
            icon={Search}
            color="text-orange-500"
            bgColor="bg-orange-50"
        >
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.5fr] gap-8">
                <div className="space-y-6">
                    <FileUploadZone
                        multiple={false}
                        maxFiles={1}
                        label="Drop scanned PDF here"
                        description="Private & secure OCR"
                    />

                    {files.length > 0 && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 space-y-6 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                            <div className="space-y-2">
                                <label className="block text-[10px] uppercase font-black text-gray-400">Language</label>
                                <div className="p-3 bg-gray-50 border border-gray-100 rounded-xl text-xs font-bold text-gray-600">
                                    English (Standard)
                                </div>
                            </div>

                            <ProcessButton
                                onProcess={handleOCR}
                                label="Extract Text"
                                processingLabel={isProcessing ? `Recognizing (${progress}%)` : "Initializing..."}
                                outputFilename="extracted_text.txt"
                            />
                        </div>
                    )}
                </div>

                <div className="relative min-h-[400px]">
                    <div className="sticky top-24 bg-white rounded-2xl border border-gray-100 shadow-sm h-[600px] flex flex-col">
                        <div className="p-4 border-b border-gray-100 flex justify-between items-center">
                            <div className="flex items-center gap-2">
                                <FileText className="w-4 h-4 text-orange-500" />
                                <span className="text-xs font-black uppercase tracking-tight text-gray-400">Result Console</span>
                            </div>
                            {extractedText && (
                                <button
                                    onClick={copyToClipboard}
                                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-50 text-[10px] font-black uppercase text-gray-500 hover:text-orange-500 transition-colors"
                                >
                                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                                    {copied ? "Copied" : "Copy All"}
                                </button>
                            )}
                        </div>
                        <div className="flex-1 overflow-auto p-6 font-mono text-sm group">
                            {isProcessing ? (
                                <div className="h-full flex flex-col items-center justify-center space-y-4 text-gray-400">
                                    <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
                                    <p className="text-xs font-bold uppercase animate-pulse">Scanning pages...</p>
                                </div>
                            ) : extractedText ? (
                                <pre className="whitespace-pre-wrap text-gray-700 leading-relaxed">
                                    {extractedText}
                                </pre>
                            ) : (
                                <div className="h-full flex flex-col items-center justify-center space-y-4 text-gray-300">
                                    <Search className="w-12 h-12 opacity-20" />
                                    <p className="text-xs font-bold uppercase max-w-[200px] text-center">
                                        Upload a PDF and click process to see results here
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </ToolLayout>
    );
}
