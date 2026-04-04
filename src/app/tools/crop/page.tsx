"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Move, Scissors } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { useFileStore } from "@/lib/store";
import { cn } from "@/lib/utils";

type PdfJsDoc = {
  numPages: number;
  getPage: (pageNumber: number) => Promise<any>;
};

type CropRect = {
  nx: number;
  ny: number;
  nw: number;
  nh: number;
};

type DragMode = "draw" | "move" | "resize-nw" | "resize-ne" | "resize-sw" | "resize-se";

type DragState = {
  mode: DragMode;
  startX: number;
  startY: number;
  startRect: CropRect | null;
};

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
    script.onerror = () => reject(new Error("Unable to load PDF preview library."));
    document.head.appendChild(script);
  });
  if (!window.pdfjsLib) throw new Error("PDF preview library is unavailable.");
  window.pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  return window.pdfjsLib;
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

const MIN_SIZE = 0.02;

export default function CropPage() {
  const { files, activeIndex } = useFileStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const previewFocusRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);

  const [pdfDoc, setPdfDoc] = useState<PdfJsDoc | null>(null);
  const [pageCount, setPageCount] = useState(1);
  const [pageNumber, setPageNumber] = useState(1);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const [cropMode, setCropMode] = useState<"all" | "current">("all");
  const [cropRect, setCropRect] = useState<CropRect | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const file = files[activeIndex]?.file || null;

  const outputName = useMemo(() => {
    const sourceName = files[activeIndex]?.name || "document.pdf";
    return `${sourceName.replace(/\.pdf$/i, "")}-cropped.pdf`;
  }, [files, activeIndex]);

  useEffect(() => {
    setPdfDoc(null);
    setPageCount(1);
    setPageNumber(1);
    setCropRect(null);
    setPreviewError(null);
  }, [file]);

  useEffect(() => {
    if (!file) return;
    let mounted = true;

    const run = async () => {
      setLoadingPreview(true);
      setPreviewError(null);
      try {
        const pdfjsLib = await ensurePdfJs();
        const bytes = await file.arrayBuffer();
        const task = pdfjsLib.getDocument({ data: bytes });
        const loaded = await task.promise;
        if (!mounted) return;
        setPdfDoc(loaded);
        setPageCount(Math.max(1, loaded.numPages || 1));
        setPageNumber(1);
      } catch (error) {
        if (!mounted) return;
        setPreviewError(error instanceof Error ? error.message : "Unable to preview PDF.");
      } finally {
        if (mounted) setLoadingPreview(false);
      }
    };

    run();
    return () => {
      mounted = false;
    };
  }, [file]);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let mounted = true;

    const renderPage = async () => {
      setLoadingPreview(true);
      setPreviewError(null);
      try {
        const page = await pdfDoc.getPage(pageNumber);
        const viewport = page.getViewport({ scale: 1.35 });
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        await page.render({ canvasContext: ctx, viewport }).promise;
      } catch (error) {
        if (!mounted) return;
        setPreviewError(error instanceof Error ? error.message : "Unable to render selected page.");
      } finally {
        if (mounted) setLoadingPreview(false);
      }
    };

    renderPage();
    return () => {
      mounted = false;
    };
  }, [pdfDoc, pageNumber]);

  useEffect(() => {
    if (!file || !previewFocusRef.current) return;
    const timer = window.setTimeout(() => {
      const target = previewFocusRef.current;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      const isOutsideView = rect.top < 0 || rect.top > window.innerHeight * 0.65;
      if (!isOutsideView) return;
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 180);
    return () => {
      window.clearTimeout(timer);
    };
  }, [file?.name, file?.size, file?.lastModified]);

  const pointFromClient = (clientX: number, clientY: number) => {
    const box = layerRef.current?.getBoundingClientRect();
    if (!box) return null;
    const x = clamp01((clientX - box.left) / box.width);
    const y = clamp01((clientY - box.top) / box.height);
    return { x, y };
  };

  const commitDragPoint = (point: { x: number; y: number }) => {
    const drag = dragRef.current;
    if (!drag) return;

    const dx = point.x - drag.startX;
    const dy = point.y - drag.startY;

    if (drag.mode === "draw") {
      const x = Math.min(drag.startX, point.x);
      const y = Math.min(drag.startY, point.y);
      const w = Math.abs(point.x - drag.startX);
      const h = Math.abs(point.y - drag.startY);
      setCropRect(
        w < MIN_SIZE || h < MIN_SIZE
          ? null
          : {
              nx: clamp01(x),
              ny: clamp01(y),
              nw: clamp01(w),
              nh: clamp01(h),
            }
      );
      return;
    }

    const source = drag.startRect;
    if (!source) return;

    if (drag.mode === "move") {
      const nx = clamp01(Math.max(0, Math.min(1 - source.nw, source.nx + dx)));
      const ny = clamp01(Math.max(0, Math.min(1 - source.nh, source.ny + dy)));
      setCropRect({ ...source, nx, ny });
      return;
    }

    let left = source.nx;
    let right = source.nx + source.nw;
    let top = source.ny;
    let bottom = source.ny + source.nh;

    if (drag.mode === "resize-nw" || drag.mode === "resize-sw") {
      left = clamp01(Math.min(right - MIN_SIZE, Math.max(0, source.nx + dx)));
    }
    if (drag.mode === "resize-ne" || drag.mode === "resize-se") {
      right = clamp01(Math.max(left + MIN_SIZE, Math.min(1, source.nx + source.nw + dx)));
    }
    if (drag.mode === "resize-nw" || drag.mode === "resize-ne") {
      top = clamp01(Math.min(bottom - MIN_SIZE, Math.max(0, source.ny + dy)));
    }
    if (drag.mode === "resize-sw" || drag.mode === "resize-se") {
      bottom = clamp01(Math.max(top + MIN_SIZE, Math.min(1, source.ny + source.nh + dy)));
    }

    setCropRect({
      nx: left,
      ny: top,
      nw: Math.max(MIN_SIZE, right - left),
      nh: Math.max(MIN_SIZE, bottom - top),
    });
  };

  const beginDrag = (mode: DragMode, e: React.PointerEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const p = pointFromClient(e.clientX, e.clientY);
    if (!p) return;
    dragRef.current = {
      mode,
      startX: p.x,
      startY: p.y,
      startRect: cropRect ? { ...cropRect } : null,
    };
    setIsDragging(true);
  };

  useEffect(() => {
    if (!isDragging) return;

    const handleMove = (e: PointerEvent) => {
      const p = pointFromClient(e.clientX, e.clientY);
      if (!p) return;
      commitDragPoint(p);
    };

    const handleUp = () => {
      dragRef.current = null;
      setIsDragging(false);
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleUp);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleUp);
    };
  }, [isDragging]);

  const handleLayerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    beginDrag("draw", e);
  };

  const handleCrop = async (): Promise<Blob | null> => {
    if (!file || !cropRect) return null;
    try {
      const bytes = await file.arrayBuffer();
      const pdf = await PDFDocument.load(bytes);
      const pages = pdf.getPages();

      pages.forEach((page, index) => {
        const shouldApply = cropMode === "all" || (cropMode === "current" && index === pageNumber - 1);
        if (!shouldApply) return;

        const width = page.getWidth();
        const height = page.getHeight();
        const x = width * cropRect.nx;
        const w = width * cropRect.nw;
        const h = height * cropRect.nh;
        const y = height * (1 - cropRect.ny - cropRect.nh);

        page.setCropBox(x, y, w, h);
        page.setMediaBox(x, y, w, h);
        page.setBleedBox(x, y, w, h);
        page.setTrimBox(x, y, w, h);
        page.setArtBox(x, y, w, h);
      });

      const out = await pdf.save();
      return new Blob([out.buffer as ArrayBuffer], { type: "application/pdf" });
    } catch (error) {
      console.error("Crop failed:", error);
      return null;
    }
  };

  return (
    <ToolLayout
      title="Crop PDF"
      description="Draw, move, and resize a crop area directly on preview, then export hard-cropped pages."
      icon={Scissors}
      color="text-amber-600"
      bgColor="bg-amber-50"
    >
      <div className="grid grid-cols-1 xl:grid-cols-[0.9fr_1.1fr] gap-8">
        <div className="space-y-6">
          <FileUploadZone
            multiple={false}
            maxFiles={1}
            label="Drop PDF to crop"
            description="Draw on preview and adjust selection handles"
          />

          {file && (
            <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5">
              <div>
                <p className="mb-2 text-sm font-semibold text-gray-800">Crop Mode</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setCropMode("all")}
                    className={cn(
                      "rounded-xl border px-3 py-2 text-xs font-semibold transition",
                      cropMode === "all"
                        ? "border-amber-300 bg-amber-50 text-amber-700"
                        : "border-gray-200 bg-white text-gray-600 hover:border-amber-200"
                    )}
                  >
                    Apply to all pages
                  </button>
                  <button
                    onClick={() => setCropMode("current")}
                    className={cn(
                      "rounded-xl border px-3 py-2 text-xs font-semibold transition",
                      cropMode === "current"
                        ? "border-amber-300 bg-amber-50 text-amber-700"
                        : "border-gray-200 bg-white text-gray-600 hover:border-amber-200"
                    )}
                  >
                    Apply to current page
                  </button>
                </div>
              </div>

              {!cropRect ? (
                <div className="rounded-xl border border-dashed border-amber-200 bg-amber-50/50 px-4 py-5 text-center text-xs font-medium text-amber-700">
                  Drag on preview to create crop area.
                </div>
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
                  <p className="font-semibold">Current Selection</p>
                  <p className="mt-1">
                    W: {Math.round(cropRect.nw * 100)}% - H: {Math.round(cropRect.nh * 100)}%
                  </p>
                  <p className="mt-1 flex items-center gap-1">
                    <Move className="h-3.5 w-3.5" />
                    Drag inside box to move. Drag corner handles to resize.
                  </p>
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCropRect(null)}
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700"
                >
                  Reset Selection
                </button>
              </div>

              <ProcessButton
                onProcess={handleCrop}
                label={cropMode === "all" ? "Crop All Pages" : `Crop Page ${pageNumber}`}
                processingLabel="Applying crop..."
                outputFilename={outputName}
                disabled={!file || !cropRect}
              />
            </div>
          )}
        </div>

        <div ref={previewFocusRef} className="relative">
          <div className="sticky top-24 space-y-4">
            <div className="rounded-2xl border border-gray-200 bg-white p-3">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-semibold text-gray-800">Interactive Crop Preview</p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                    disabled={pageNumber <= 1}
                    className="rounded-lg border border-gray-200 bg-white p-1.5 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="text-xs font-medium text-gray-600">
                    Page {pageNumber} / {pageCount}
                  </span>
                  <button
                    onClick={() => setPageNumber((p) => Math.min(pageCount, p + 1))}
                    disabled={pageNumber >= pageCount}
                    className="rounded-lg border border-gray-200 bg-white p-1.5 disabled:opacity-40"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {previewError ? (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {previewError}
                </div>
              ) : (
                <div className="relative overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
                  <canvas ref={canvasRef} className="h-auto w-full" />

                  <div
                    ref={layerRef}
                    className="absolute inset-0 cursor-crosshair"
                    onPointerDown={handleLayerPointerDown}
                    style={{ touchAction: "none" }}
                  >
                    {cropRect ? (
                      <div
                        className="absolute border-2 border-amber-500 bg-black/25"
                        style={{
                          left: `${cropRect.nx * 100}%`,
                          top: `${cropRect.ny * 100}%`,
                          width: `${cropRect.nw * 100}%`,
                          height: `${cropRect.nh * 100}%`,
                        }}
                        onPointerDown={(e) => beginDrag("move", e)}
                      >
                        <button
                          type="button"
                          aria-label="Resize from top-left"
                          onPointerDown={(e) => beginDrag("resize-nw", e)}
                          className="absolute -left-2 -top-2 h-4 w-4 rounded-full border border-white bg-amber-500"
                        />
                        <button
                          type="button"
                          aria-label="Resize from top-right"
                          onPointerDown={(e) => beginDrag("resize-ne", e)}
                          className="absolute -right-2 -top-2 h-4 w-4 rounded-full border border-white bg-amber-500"
                        />
                        <button
                          type="button"
                          aria-label="Resize from bottom-left"
                          onPointerDown={(e) => beginDrag("resize-sw", e)}
                          className="absolute -bottom-2 -left-2 h-4 w-4 rounded-full border border-white bg-amber-500"
                        />
                        <button
                          type="button"
                          aria-label="Resize from bottom-right"
                          onPointerDown={(e) => beginDrag("resize-se", e)}
                          className="absolute -bottom-2 -right-2 h-4 w-4 rounded-full border border-white bg-amber-500"
                        />
                      </div>
                    ) : null}
                  </div>

                  {loadingPreview && (
                    <div className="absolute inset-0 grid place-items-center bg-white/60 text-sm font-medium text-gray-600">
                      Loading page...
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </ToolLayout>
  );
}
