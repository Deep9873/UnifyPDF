"use client";

import { useState } from "react";
import { FileType, Globe, Code, Download } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { ProcessButton } from "@/components/tools/process-button";
import { getApiErrorMessage } from "@/lib/client/api-error";
import { fetchWithRetry } from "@/lib/client/fetch-with-retry";
import { cn } from "@/lib/utils";

type InputMode = "url" | "code" | "file";

export default function HtmlToPdfPage() {
    const [mode, setMode] = useState<InputMode>("code");
    const [url, setUrl] = useState("");
    const [htmlCode, setHtmlCode] = useState("<h1>My PDF</h1><p>Created with UnifyPDF</p>");
    const [uploadedHtml, setUploadedHtml] = useState("");
    const [isProcessing, setIsProcessing] = useState(false);
    const [uiError, setUiError] = useState<string | null>(null);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            setUiError(null);
            const text = await file.text();
            setUploadedHtml(text);
        } catch (err) {
            console.error("File read failed:", err);
            setUiError("Could not read this HTML file. Please try another file.");
        }
    };

    const handleConvert = async (): Promise<Blob | null> => {
        setIsProcessing(true);
        setUiError(null);
        try {
            if (mode === "url") {
                const response = await fetchWithRetry("/api/tools/html-to-pdf", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ url }),
                });

                if (!response.ok) {
                    throw new Error(await getApiErrorMessage(response, "Could not convert this website"));
                }

                const blob = await response.blob();
                setIsProcessing(false);
                return blob;
            }

            const form = new FormData();
            form.append("mode", mode);
            form.append("html", mode === "file" ? uploadedHtml : htmlCode);
            const response = await fetchWithRetry("/api/tools/html-to-pdf", {
                method: "POST",
                body: form,
            });

            if (!response.ok) {
                throw new Error(await getApiErrorMessage(response, "Could not convert this HTML"));
            }

            const blob = await response.blob();
            setIsProcessing(false);
            return blob;
        } catch (error: any) {
            console.error("HTML to PDF failed:", error);
            setIsProcessing(false);
            setUiError(error?.message || "Conversion failed.");
            return null;
        }
    };

    return (
        <ToolLayout
            title="HTML to PDF"
            description="Convert web pages, snippets or files into high-quality PDF documents."
            icon={FileType}
            color="text-brand-primary"
            bgColor="bg-orange-50/50"
        >
            <div className="max-w-4xl mx-auto space-y-8">
                <div className="flex bg-gray-50 p-1.5 rounded-2xl gap-1 w-full sm:w-[520px] mx-auto">
                    {[
                        { id: "url" as const, label: "Website URL", icon: Globe },
                        { id: "code" as const, label: "HTML Code", icon: Code },
                        { id: "file" as const, label: "HTML File", icon: Download },
                    ].map((m) => (
                        <button
                            key={m.id}
                            onClick={() => {
                                setMode(m.id);
                                setUiError(null);
                            }}
                            className={cn(
                                "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all",
                                mode === m.id
                                    ? "bg-white text-brand-primary shadow-sm border border-gray-100"
                                    : "text-gray-400 hover:text-gray-600"
                            )}
                        >
                            <m.icon className="w-3.5 h-3.5" />
                            {m.label}
                        </button>
                    ))}
                </div>

                <div className="bg-white rounded-3xl border border-gray-100 p-8 shadow-soft space-y-6">
                    {mode === "url" && (
                        <div className="space-y-4">
                            <label className="block text-[10px] uppercase font-black text-gray-400">Target Website</label>
                            <div className="relative">
                                <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-brand-secondary/40" />
                                <input
                                    type="url"
                                    value={url}
                                    onChange={(e) => {
                                        setUrl(e.target.value);
                                        if (uiError) setUiError(null);
                                    }}
                                    className="w-full pl-12 pr-4 py-4 rounded-2xl border border-gray-100 bg-gray-50 font-medium text-sm focus:ring-2 focus:ring-brand-primary outline-none transition-all"
                                    placeholder="https://example.com"
                                />
                            </div>
                            <p className="text-[10px] text-gray-400 italic">
                                Note: Modern sites with complex scripts may not capture perfectly.
                            </p>
                        </div>
                    )}

                    {mode === "code" && (
                        <div className="space-y-4">
                            <label className="block text-[10px] uppercase font-black text-gray-400">HTML Source</label>
                            <textarea
                                value={htmlCode}
                                onChange={(e) => {
                                    setHtmlCode(e.target.value);
                                    if (uiError) setUiError(null);
                                }}
                                className="w-full h-64 p-6 rounded-2xl border border-gray-100 bg-gray-50 font-mono text-sm focus:ring-2 focus:ring-brand-primary outline-none transition-all leading-relaxed"
                                placeholder="<div>Your HTML here...</div>"
                            />
                        </div>
                    )}

                    {mode === "file" && (
                        <div className="space-y-4 text-center">
                            <div className="border-2 border-dashed border-gray-100 rounded-3xl p-16 hover:border-brand-primary/50 transition-colors bg-gray-50/50">
                                <input type="file" accept=".html" onChange={handleFileChange} className="hidden" id="html-upload" />
                                <label htmlFor="html-upload" className="cursor-pointer block space-y-4">
                                    <div className="w-16 h-16 bg-white rounded-2xl shadow-sm flex items-center justify-center mx-auto text-brand-primary">
                                        <Download className="w-8 h-8" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-gray-700">Choose .html file to upload</p>
                                        <p className="text-xs text-gray-400 mt-1">Files are converted securely on the server</p>
                                    </div>
                                </label>
                                {uploadedHtml && (
                                    <p className="mt-4 text-xs font-black text-brand-primary uppercase tracking-widest">
                                        File loaded and ready to convert
                                    </p>
                                )}
                            </div>
                        </div>
                    )}

                    {uiError && (
                        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                            {uiError}
                        </div>
                    )}

                    <div className="pt-4 border-t border-gray-100">
                        <ProcessButton
                            onProcess={handleConvert}
                            label="Generate PDF"
                            processingLabel="Rendering Content..."
                            outputFilename="webpage.pdf"
                            disabled={mode === "url" ? !url : mode === "file" ? !uploadedHtml : !htmlCode}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-6 rounded-2xl bg-orange-50/50 border border-orange-100/50">
                        <h4 className="text-[11px] font-black uppercase text-brand-primary mb-2">High Quality Capture</h4>
                        <p className="text-xs text-gray-500 leading-relaxed font-medium">
                            URL mode uses a server-side document renderer for more reliable website capture.
                        </p>
                    </div>
                    <div className="p-6 rounded-2xl bg-orange-50/50 border border-orange-100/50">
                        <h4 className="text-[11px] font-black uppercase text-brand-primary mb-2">Privacy Guaranteed</h4>
                        <p className="text-xs text-gray-500 leading-relaxed font-medium">
                            HTML content is processed only for conversion and is not stored after the request finishes.
                        </p>
                    </div>
                </div>
            </div>
        </ToolLayout>
    );
}
