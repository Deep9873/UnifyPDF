"use client";

import { useEffect, useRef, useState } from "react";
import {
    ChevronLeft,
    ChevronRight,
    Eye,
    ExternalLink,
    FileText,
    Loader2,
    Move,
    ZoomIn,
    ZoomOut,
} from "lucide-react";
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

declare global {
    interface Window {
        pdfjsLib?: any;
        __unifypdfPdfJsPromise?: Promise<any>;
    }
}

type DragState = {
    pointerId: number | null;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
};

const MIN_ZOOM = 0.8;
const MAX_ZOOM = 2.5;
const ZOOM_STEP = 0.2;

function clamp(value: number, min: number, max: number) {
    return Math.min(Math.max(value, min), max);
}

async function loadPdfJs() {
    if (typeof window === "undefined") {
        throw new Error("PDF preview is only available in the browser.");
    }

    if (window.pdfjsLib) {
        return window.pdfjsLib;
    }

    if (!window.__unifypdfPdfJsPromise) {
        window.__unifypdfPdfJsPromise = new Promise((resolve, reject) => {
            const existing = document.querySelector<HTMLScriptElement>('script[data-unifypdf-pdfjs="true"]');
            if (existing) {
                existing.addEventListener("load", () => resolve(window.pdfjsLib));
                existing.addEventListener("error", () => reject(new Error("PDF.js failed to load.")));
                return;
            }

            const script = document.createElement("script");
            script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
            script.async = true;
            script.dataset.unifypdfPdfjs = "true";
            script.onload = () => resolve(window.pdfjsLib);
            script.onerror = () => reject(new Error("PDF.js failed to load."));
            document.head.appendChild(script);
        });
    }

    const pdfjsLib = await window.__unifypdfPdfJsPromise;
    if (!pdfjsLib) {
        throw new Error("PDF.js failed to initialize.");
    }

    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;
    return pdfjsLib;
}

export function PDFPreview({
    file,
    scale = 1,
    pageNumber = 1,
    className,
    onRenderComplete,
    customDraw,
    autoFocusOnFileChange = true,
}: PDFPreviewProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const rootRef = useRef<HTMLDivElement>(null);
    const viewportRef = useRef<HTMLDivElement>(null);
    const lastAutoFocusKeyRef = useRef<string | null>(null);
    const pdfRef = useRef<any>(null);
    const objectUrlRef = useRef<string | null>(null);
    const dragStateRef = useRef<DragState>({
        pointerId: null,
        startX: 0,
        startY: 0,
        scrollLeft: 0,
        scrollTop: 0,
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [pageCount, setPageCount] = useState(0);
    const [currentPage, setCurrentPage] = useState(pageNumber);
    const [zoom, setZoom] = useState(scale);
    const [documentKey, setDocumentKey] = useState("");
    const [isDragging, setIsDragging] = useState(false);
    const [viewportWidth, setViewportWidth] = useState(0);
    const [panAvailable, setPanAvailable] = useState(false);

    useEffect(() => {
        setZoom(scale);
    }, [scale]);

    useEffect(() => {
        setCurrentPage(pageNumber);
    }, [pageNumber]);

    useEffect(() => {
        if (!autoFocusOnFileChange || !file || !rootRef.current) return;

        const fileKey = `${file.name}:${file.size}:${file.lastModified}`;
        if (lastAutoFocusKeyRef.current === fileKey) return;
        lastAutoFocusKeyRef.current = fileKey;

        const timer = window.setTimeout(() => {
            const target = rootRef.current;
            if (!target) return;
            const rect = target.getBoundingClientRect();
            const isOutsideView = rect.top < 0 || rect.top > window.innerHeight * 0.65;
            if (!isOutsideView) return;
            target.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 160);

        return () => {
            window.clearTimeout(timer);
        };
    }, [autoFocusOnFileChange, file?.name, file?.size, file?.lastModified]);

    useEffect(() => {
        let cancelled = false;

        const loadDocument = async () => {
            if (!file) {
                pdfRef.current = null;
                setPageCount(0);
                setError(null);
                return;
            }

            setLoading(true);
            setError(null);

            try {
                const pdfjsLib = await loadPdfJs();
                const arrayBuffer = await file.arrayBuffer();
                const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
                const pdf = await loadingTask.promise;

                if (cancelled) {
                    try {
                        loadingTask.destroy?.();
                    } catch {
                        // Ignore cleanup failure.
                    }
                    return;
                }

                pdfRef.current = pdf;
                setPageCount(pdf.numPages);
                setCurrentPage((prev) => clamp(pageNumber || prev || 1, 1, pdf.numPages));
                setDocumentKey(`${file.name}:${file.size}:${file.lastModified}`);
            } catch (err) {
                console.error("Preview document load failed:", err);
                if (!cancelled) {
                    setError("Failed to load PDF preview.");
                    pdfRef.current = null;
                    setPageCount(0);
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        void loadDocument();
        return () => {
            cancelled = true;
        };
    }, [file, pageNumber]);

    useEffect(() => {
        let cancelled = false;

        const renderPage = async () => {
            if (!file || !pdfRef.current || !canvasRef.current || pageCount === 0) return;

            setLoading(true);
            setError(null);

            try {
                const safePage = clamp(currentPage, 1, pageCount);
                const page = await pdfRef.current.getPage(safePage);
                const baseViewport = page.getViewport({ scale: 1 });
                const fitScale =
                    viewportWidth > 0
                        ? Math.min(1, viewportWidth / Math.max(baseViewport.width, 1))
                        : 1;
                const viewport = page.getViewport({ scale: fitScale * zoom });
                const canvas = canvasRef.current;
                const context = canvas.getContext("2d");
                if (!context) {
                    throw new Error("Canvas context unavailable.");
                }

                canvas.height = Math.ceil(viewport.height);
                canvas.width = Math.ceil(viewport.width);
                await page.render({ canvasContext: context, viewport }).promise;

                if (cancelled) return;

                if (customDraw) {
                    customDraw(context, canvas.width, canvas.height, safePage - 1);
                }

                const viewportNode = viewportRef.current;
                if (viewportNode) {
                    setPanAvailable(
                        canvas.width > viewportNode.clientWidth || canvas.height > viewportNode.clientHeight
                    );
                }

                if (onRenderComplete) {
                    onRenderComplete(canvas);
                }
            } catch (err) {
                console.error("Preview render failed:", err);
                if (!cancelled) {
                    setError("Failed to render preview.");
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        void renderPage();
        return () => {
            cancelled = true;
        };
    }, [file, currentPage, zoom, customDraw, onRenderComplete, pageCount, documentKey, viewportWidth]);

    useEffect(() => {
        return () => {
            if (objectUrlRef.current) {
                URL.revokeObjectURL(objectUrlRef.current);
                objectUrlRef.current = null;
            }
        };
    }, []);

    useEffect(() => {
        const viewport = viewportRef.current;
        if (!viewport) return;

        const syncViewportWidth = () => {
            const nextWidth = Math.max(0, viewport.clientWidth - 32);
            setViewportWidth((prev) => (Math.abs(prev - nextWidth) > 1 ? nextWidth : prev));
        };

        syncViewportWidth();

        if (typeof ResizeObserver !== "undefined") {
            const observer = new ResizeObserver(() => syncViewportWidth());
            observer.observe(viewport);
            return () => observer.disconnect();
        }

        window.addEventListener("resize", syncViewportWidth);
        return () => window.removeEventListener("resize", syncViewportWidth);
    }, []);

    useEffect(() => {
        if (!isDragging) return;

        const stopDragging = () => {
            dragStateRef.current.pointerId = null;
            setIsDragging(false);
        };

        window.addEventListener("pointerup", stopDragging);
        window.addEventListener("pointercancel", stopDragging);

        return () => {
            window.removeEventListener("pointerup", stopDragging);
            window.removeEventListener("pointercancel", stopDragging);
        };
    }, [isDragging]);

    useEffect(() => {
        if (panAvailable) return;
        const viewport = viewportRef.current;
        if (!viewport) return;
        viewport.scrollLeft = 0;
        viewport.scrollTop = 0;
    }, [panAvailable, currentPage, documentKey]);

    const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
        const viewport = viewportRef.current;
        if (!viewport) return;

        const canPan =
            viewport.scrollWidth > viewport.clientWidth + 4 ||
            viewport.scrollHeight > viewport.clientHeight + 4;

        if (!canPan) return;

        dragStateRef.current = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            scrollLeft: viewport.scrollLeft,
            scrollTop: viewport.scrollTop,
        };

        setIsDragging(true);
        viewport.setPointerCapture(event.pointerId);
        event.preventDefault();
    };

    const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
        const viewport = viewportRef.current;
        const dragState = dragStateRef.current;
        if (!viewport || !isDragging || dragState.pointerId !== event.pointerId) return;

        viewport.scrollLeft = dragState.scrollLeft - (event.clientX - dragState.startX);
        viewport.scrollTop = dragState.scrollTop - (event.clientY - dragState.startY);
    };

    const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
        const viewport = viewportRef.current;
        if (viewport && dragStateRef.current.pointerId === event.pointerId) {
            try {
                viewport.releasePointerCapture(event.pointerId);
            } catch {
                // Ignore if capture is already released.
            }
        }
        dragStateRef.current.pointerId = null;
        setIsDragging(false);
    };

    const openInNewTab = () => {
        if (!file) return;
        if (objectUrlRef.current) {
            URL.revokeObjectURL(objectUrlRef.current);
        }
        objectUrlRef.current = URL.createObjectURL(file);
        window.open(objectUrlRef.current, "_blank", "noopener,noreferrer");
    };

    if (!file) {
        return (
            <div className={cn("flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-gray-100 bg-gray-50/50 p-12", className)}>
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-sm">
                    <FileText className="h-8 w-8 text-gray-300" />
                </div>
                <p className="text-sm font-medium text-gray-500">Upload a PDF to see preview</p>
            </div>
        );
    }

    return (
        <div ref={rootRef} className={cn("relative rounded-[28px] border border-gray-100 bg-white p-3 shadow-sm sm:p-4", className)}>
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <div>
                    <h3 className="flex items-center gap-2 text-sm font-bold text-gray-900">
                        <Eye className="h-4 w-4 text-primary-500" />
                        Live Preview
                    </h3>
                    <p className="mt-1 max-w-[320px] break-all text-xs text-gray-500">{file.name}</p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                    <div className="inline-flex w-full items-center justify-between gap-1 rounded-full border border-gray-200 bg-gray-50 px-2 py-1 sm:w-auto sm:justify-start">
                        <button
                            type="button"
                            onClick={() => setZoom((prev) => clamp(prev - ZOOM_STEP, MIN_ZOOM, MAX_ZOOM))}
                            className="rounded-lg p-1.5 text-gray-500 transition hover:bg-white hover:text-primary-600"
                            aria-label="Zoom out"
                        >
                            <ZoomOut className="h-4 w-4" />
                        </button>
                        <span className="min-w-[56px] text-center text-xs font-semibold text-gray-700">
                            {Math.round(zoom * 100)}%
                        </span>
                        <button
                            type="button"
                            onClick={() => setZoom((prev) => clamp(prev + ZOOM_STEP, MIN_ZOOM, MAX_ZOOM))}
                            className="rounded-lg p-1.5 text-gray-500 transition hover:bg-white hover:text-primary-600"
                            aria-label="Zoom in"
                        >
                            <ZoomIn className="h-4 w-4" />
                        </button>
                    </div>

                    <div className="inline-flex w-full items-center justify-between gap-1 rounded-full border border-gray-200 bg-gray-50 px-2 py-1 sm:w-auto sm:justify-start">
                        <button
                            type="button"
                            onClick={() => setCurrentPage((prev) => clamp(prev - 1, 1, Math.max(pageCount, 1)))}
                            disabled={currentPage <= 1}
                            className="rounded-lg p-1.5 text-gray-500 transition hover:bg-white hover:text-primary-600 disabled:cursor-not-allowed disabled:opacity-40"
                            aria-label="Previous page"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </button>
                        <span className="min-w-[74px] text-center text-xs font-semibold text-gray-700">
                            {pageCount > 0 ? `${currentPage}/${pageCount}` : "1/1"}
                        </span>
                        <button
                            type="button"
                            onClick={() => setCurrentPage((prev) => clamp(prev + 1, 1, Math.max(pageCount, 1)))}
                            disabled={currentPage >= pageCount}
                            className="rounded-lg p-1.5 text-gray-500 transition hover:bg-white hover:text-primary-600 disabled:cursor-not-allowed disabled:opacity-40"
                            aria-label="Next page"
                        >
                            <ChevronRight className="h-4 w-4" />
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={openInNewTab}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-semibold text-gray-700 transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-600 sm:w-auto"
                    >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Open Large
                    </button>
                </div>
            </div>

            <div className="mb-4 flex items-center gap-2 rounded-2xl border border-gray-100 bg-gray-50/80 px-3 py-2 text-xs text-gray-600">
                <Move className="h-4 w-4 text-primary-500" />
                {panAvailable
                    ? "Drag inside the preview to move around while zoomed in."
                    : "Preview opens at the natural panel size by default. Zoom in to drag and inspect details."}
            </div>

            <div className="relative overflow-hidden rounded-[24px] border border-gray-100 bg-[radial-gradient(circle_at_top,_rgba(67,35,113,0.08),_transparent_38%),linear-gradient(180deg,#ffffff_0%,#f8fafc_100%)] p-4">
                <div
                    ref={viewportRef}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    className={cn(
                        "min-h-[360px] overflow-auto rounded-[20px] border border-white/60 bg-slate-100/70 p-3 shadow-inner sm:min-h-[440px] sm:p-4",
                        panAvailable ? "select-none" : ""
                    )}
                    style={{
                        cursor: panAvailable ? (isDragging ? "grabbing" : "grab") : "default",
                        touchAction: panAvailable ? "none" : "auto",
                    }}
                >
                    <div
                        className={cn(
                            "flex items-start",
                            panAvailable ? "w-max min-w-max justify-start" : "min-w-full justify-center"
                        )}
                    >
                        {error ? (
                            <p className="mt-16 text-sm text-red-500">{error}</p>
                        ) : (
                            <canvas
                                ref={canvasRef}
                                className="block flex-none rounded-md bg-white shadow-[0_30px_80px_rgba(15,23,42,0.16)] transition-opacity duration-300"
                                style={{ opacity: loading ? 0.5 : 1 }}
                            />
                        )}
                    </div>
                </div>

                {loading && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-white/35 backdrop-blur-[1px]">
                        <div className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/90 px-4 py-2 text-sm font-semibold text-slate-700 shadow-lg">
                            <Loader2 className="h-4 w-4 animate-spin text-primary-500" />
                            Rendering page preview
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
