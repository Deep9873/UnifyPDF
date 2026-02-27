"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, FileText, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface PDFPreviewProps {
    file: File | null;
    scale?: number;
    pageNumber?: number;
    className?: string;
    onRenderComplete?: (canvas: HTMLCanvasElement) => void;
    customDraw?: (ctx: CanvasRenderingContext2D, width: number, height: number, pageIndex: number) => void;
    autoFocusOnFileChange?: boolean;
}

export function PDFPreview({
    file,
    scale = 1.1,
    pageNumber = 1,
    className,
    onRenderComplete,
    customDraw,
    autoFocusOnFileChange = true,
}: PDFPreviewProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const rootRef = useRef<HTMLDivElement>(null);
    const lastAutoFocusKeyRef = useRef<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!autoFocusOnFileChange || !file || !rootRef.current) return;

        const fileKey = `${file.name}:${file.size}:${file.lastModified}`;
        if (lastAutoFocusKeyRef.current === fileKey) return;
        lastAutoFocusKeyRef.current = fileKey;

        const timer = window.setTimeout(() => {
            const target = rootRef.current;
            if (!target) return;
            const rect = target.getBoundingClientRect();
            const isOutsideView =
                rect.top < 0 || rect.top > window.innerHeight * 0.65;
            if (!isOutsideView) return;
            target.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 160);

        return () => {
            window.clearTimeout(timer);
        };
    }, [autoFocusOnFileChange, file?.name, file?.size, file?.lastModified]);

    useEffect(() => {
        if (!file) return;

        let isMounted = true;
        const render = async () => {
            setLoading(true);
            setError(null);
            try {
                const arrayBuffer = await file.arrayBuffer();

                let pdfjsLib = (window as any).pdfjsLib;
                if (!pdfjsLib) {
                    // Load if not present
                    const script = document.createElement("script");
                    script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
                    script.async = true;
                    document.head.appendChild(script);
                    await new Promise((resolve) => {
                        script.onload = resolve;
                    });
                    pdfjsLib = (window as any).pdfjsLib;
                }

                if (!pdfjsLib) throw new Error("PDF.js failed to load");
                pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

                const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
                const pdf = await loadingTask.promise;

                // Ensure page number is within bounds
                const totalPages = pdf.numPages;
                const safePageNumber = Math.min(Math.max(1, pageNumber), totalPages);

                const page = await pdf.getPage(safePageNumber);
                const viewport = page.getViewport({ scale });

                if (!isMounted || !canvasRef.current) return;

                const canvas = canvasRef.current;
                const context = canvas.getContext("2d");
                if (!context) return;

                canvas.height = viewport.height;
                canvas.width = viewport.width;

                await page.render({ canvasContext: context, viewport }).promise;

                if (customDraw) {
                    customDraw(context, canvas.width, canvas.height, safePageNumber - 1);
                }

                if (onRenderComplete) {
                    onRenderComplete(canvas);
                }
            } catch (err) {
                console.error("Preview render failed:", err);
                if (isMounted) setError("Failed to render preview");
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        render();
        return () => { isMounted = false; };
    }, [file, scale, pageNumber, customDraw]);

    if (!file) {
        return (
            <div className={cn("flex flex-col items-center justify-center p-12 border-2 border-dashed border-gray-100 rounded-3xl bg-gray-50/50", className)}>
                <div className="w-16 h-16 rounded-full bg-white shadow-sm flex items-center justify-center mb-4">
                    <FileText className="w-8 h-8 text-gray-300" />
                </div>
                <p className="text-sm text-gray-500 font-medium">Upload a PDF to see preview</p>
            </div>
        );
    }

    return (
        <div ref={rootRef} className={cn("relative group", className)}>
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                    <Eye className="w-4 h-4 text-primary-500" /> Live Preview
                </h3>
                {loading && <Loader2 className="w-4 h-4 animate-spin text-primary-500" />}
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-2 shadow-sm flex items-center justify-center overflow-hidden min-h-[400px]">
                {error ? (
                    <p className="text-xs text-red-500">{error}</p>
                ) : (
                    <canvas ref={canvasRef} className="max-w-full shadow-2xl rounded-sm transition-opacity duration-300" style={{ opacity: loading ? 0.5 : 1 }} />
                )}
            </div>
        </div>
    );
}
