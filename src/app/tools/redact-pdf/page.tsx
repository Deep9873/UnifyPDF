"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Shield, Trash2, ZoomIn, ZoomOut } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { useFileStore } from "@/lib/store";

type PdfJsDoc = {
  numPages: number;
  getPage: (pageNumber: number) => Promise<any>;
};

type RedactionRect = {
  id: string;
  page: number;
  nx: number;
  ny: number;
  nw: number;
  nh: number;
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

async function canvasToPngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((value) => {
      if (!value) {
        reject(new Error("Failed to create canvas blob."));
        return;
      }
      resolve(value);
    }, "image/png");
  });
  const buffer = await blob.arrayBuffer();
  return new Uint8Array(buffer);
}

export default function RedactPdfPage() {
  const { files, activeIndex } = useFileStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const previewFocusRef = useRef<HTMLDivElement>(null);
  const [pdfDoc, setPdfDoc] = useState<PdfJsDoc | null>(null);
  const [pageCount, setPageCount] = useState(1);
  const [pageNumber, setPageNumber] = useState(1);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [rects, setRects] = useState<RedactionRect[]>([]);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragCurrent, setDragCurrent] = useState<{ x: number; y: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

  const file = files[activeIndex]?.file || null;
  const outputName = useMemo(() => {
    const sourceName = files[activeIndex]?.name || "document.pdf";
    return `${sourceName.replace(/\.pdf$/i, "")}-redacted.pdf`;
  }, [files, activeIndex]);

  useEffect(() => {
    setPdfDoc(null);
    setPageCount(1);
    setPageNumber(1);
    setRects([]);
    setDragStart(null);
    setDragCurrent(null);
    setZoom(1);
    setCanvasSize({ width: 0, height: 0 });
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
        setPageCount(loaded.numPages || 1);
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
        setCanvasSize({
          width: Math.ceil(viewport.width),
          height: Math.ceil(viewport.height),
        });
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

  const activeRects = useMemo(
    () => rects.filter((r) => r.page === pageNumber),
    [rects, pageNumber]
  );

  const draftRect = useMemo(() => {
    if (!dragStart || !dragCurrent) return null;
    const x = Math.min(dragStart.x, dragCurrent.x);
    const y = Math.min(dragStart.y, dragCurrent.y);
    const w = Math.abs(dragStart.x - dragCurrent.x);
    const h = Math.abs(dragStart.y - dragCurrent.y);
    if (w < 0.002 || h < 0.002) return null;
    return { x, y, w, h };
  }, [dragStart, dragCurrent]);

  const pointFromClient = (clientX: number, clientY: number) => {
    const box = layerRef.current?.getBoundingClientRect();
    if (!box) return null;
    const x = clamp01((clientX - box.left) / box.width);
    const y = clamp01((clientY - box.top) / box.height);
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const p = pointFromClient(e.clientX, e.clientY);
    if (!p) return;
    setDragStart(p);
    setDragCurrent(p);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStart) return;
    const p = pointFromClient(e.clientX, e.clientY);
    if (!p) return;
    setDragCurrent(p);
  };

  const handlePointerUp = () => {
    if (!dragStart || !dragCurrent) {
      setDragStart(null);
      setDragCurrent(null);
      return;
    }
    const x = Math.min(dragStart.x, dragCurrent.x);
    const y = Math.min(dragStart.y, dragCurrent.y);
    const w = Math.abs(dragStart.x - dragCurrent.x);
    const h = Math.abs(dragStart.y - dragCurrent.y);

    if (w >= 0.002 && h >= 0.002) {
      const id = `${pageNumber}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setRects((prev) => [...prev, { id, page: pageNumber, nx: x, ny: y, nw: w, nh: h }]);
    }

    setDragStart(null);
    setDragCurrent(null);
  };

  const undoLast = () => {
    setRects((prev) => prev.slice(0, -1));
  };

  const clearCurrentPage = () => {
    setRects((prev) => prev.filter((r) => r.page !== pageNumber));
  };

  const removeRect = (id: string) => {
    setRects((prev) => prev.filter((r) => r.id !== id));
  };

  const handleRedact = async (): Promise<Blob | null> => {
    if (!file || rects.length === 0) return null;
    try {
      const bytes = await file.arrayBuffer();
      const source = await PDFDocument.load(bytes);
      const target = await PDFDocument.create();
      const pdfjsLib = await ensurePdfJs();
      const previewTask = pdfjsLib.getDocument({ data: bytes });
      const previewDoc = await previewTask.promise;

      const totalPages = source.getPageCount();
      for (let pageNumberIndex = 1; pageNumberIndex <= totalPages; pageNumberIndex += 1) {
        const pageRects = rects.filter((r) => r.page === pageNumberIndex);

        if (pageRects.length === 0) {
          const [copied] = await target.copyPages(source, [pageNumberIndex - 1]);
          target.addPage(copied);
          continue;
        }

        const sourcePage = source.getPage(pageNumberIndex - 1);
        const previewPage = await previewDoc.getPage(pageNumberIndex);
        const viewport = previewPage.getViewport({ scale: 2 });

        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          throw new Error("Canvas context unavailable.");
        }

        await previewPage.render({ canvasContext: ctx, viewport }).promise;
        ctx.fillStyle = "#000000";
        for (const rect of pageRects) {
          ctx.fillRect(
            rect.nx * viewport.width,
            rect.ny * viewport.height,
            rect.nw * viewport.width,
            rect.nh * viewport.height
          );
        }

        const pngBytes = await canvasToPngBytes(canvas);
        const embedded = await target.embedPng(pngBytes);
        const width = sourcePage.getWidth();
        const height = sourcePage.getHeight();
        const outPage = target.addPage([width, height]);
        outPage.drawImage(embedded, { x: 0, y: 0, width, height });
      }

      const out = await target.save();
      return new Blob([out.buffer as ArrayBuffer], { type: "application/pdf" });
    } catch (error) {
      console.error("Redaction failed:", error);
      return null;
    }
  };

  return (
    <ToolLayout
      title="Redact PDF"
      description="Draw over sensitive areas directly on the page preview and export a flattened, permanent redaction."
      icon={Shield}
      color="text-rose-600"
      bgColor="bg-rose-50"
    >
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="min-w-0 space-y-4">
          <FileUploadZone
            multiple={false}
            maxFiles={1}
            label="Drop PDF here"
            description="Click and drag on preview to select redaction regions"
          />

          {file && (
            <div ref={previewFocusRef} className="rounded-2xl border border-gray-200 bg-white p-4">
              <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm font-semibold text-gray-800">Redaction Canvas</div>
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <button
                    onClick={() => setZoom((value) => Math.max(0.7, Number((value - 0.15).toFixed(2))))}
                    className="rounded-lg border border-gray-200 bg-white p-1.5"
                    aria-label="Zoom out"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <span className="min-w-[56px] text-center text-xs font-medium text-gray-600">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    onClick={() => setZoom((value) => Math.min(2.5, Number((value + 0.15).toFixed(2))))}
                    className="rounded-lg border border-gray-200 bg-white p-1.5"
                    aria-label="Zoom in"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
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
                <div className="relative max-w-full overflow-auto rounded-xl border border-gray-200 bg-gray-50" style={{ maxHeight: "75vh" }}>
                  <div
                    className="relative"
                    style={{
                      width: canvasSize.width ? canvasSize.width * zoom : undefined,
                      height: canvasSize.height ? canvasSize.height * zoom : undefined,
                      minWidth: canvasSize.width ? Math.max(Math.min(canvasSize.width * zoom, canvasSize.width * 2.5), 320) : 320,
                    }}
                  >
                    <canvas
                      ref={canvasRef}
                      className="block"
                      style={{
                        width: canvasSize.width ? canvasSize.width * zoom : undefined,
                        height: canvasSize.height ? canvasSize.height * zoom : undefined,
                      }}
                    />

                    <div
                      ref={layerRef}
                      className="absolute inset-0 cursor-crosshair"
                      onPointerDown={handlePointerDown}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      onPointerCancel={handlePointerUp}
                      onPointerLeave={handlePointerUp}
                      style={{ touchAction: "none" }}
                    >
                      {activeRects.map((rect) => (
                        <div
                          key={rect.id}
                          className="absolute border border-red-600 bg-black/70"
                          style={{
                            left: `${rect.nx * 100}%`,
                            top: `${rect.ny * 100}%`,
                            width: `${rect.nw * 100}%`,
                            height: `${rect.nh * 100}%`,
                          }}
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeRect(rect.id);
                            }}
                            className="absolute -right-2 -top-2 rounded-full bg-white p-1 text-red-600 shadow"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}

                      {draftRect && (
                        <div
                          className="absolute border border-red-500 bg-red-500/20"
                          style={{
                            left: `${draftRect.x * 100}%`,
                            top: `${draftRect.y * 100}%`,
                            width: `${draftRect.w * 100}%`,
                            height: `${draftRect.h * 100}%`,
                          }}
                        />
                      )}
                    </div>
                  </div>

                  {loadingPreview && (
                    <div className="absolute inset-0 grid place-items-center bg-white/60 text-sm font-medium text-gray-600">
                      Loading page...
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="min-w-0 space-y-4">
          <div className="rounded-2xl border border-gray-200 bg-white p-4">
            <p className="text-sm font-semibold text-gray-800 mb-2">Redaction Controls</p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={undoLast}
                className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700"
              >
                Undo Last
              </button>
              <button
                onClick={clearCurrentPage}
                className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700"
              >
                Clear Page {pageNumber}
              </button>
            </div>
            <p className="mt-3 text-xs text-amber-700 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
              Redaction is permanent in exported output. Verify all selected regions before downloading.
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-4">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-semibold text-gray-800">Selected Regions</p>
              <span className="text-xs font-semibold text-red-600">{rects.length}</span>
            </div>
            {rects.length === 0 ? (
              <p className="text-sm text-gray-500">No redaction regions selected yet.</p>
            ) : (
              <ul className="max-h-64 space-y-2 overflow-auto">
                {rects.map((rect) => (
                  <li key={rect.id} className="rounded-lg border border-gray-200 bg-gray-50 p-2 text-xs text-gray-700">
                    Page {rect.page} - {Math.round(rect.nw * 100)}% x {Math.round(rect.nh * 100)}%
                  </li>
                ))}
              </ul>
            )}
          </div>

          <ProcessButton
            onProcess={handleRedact}
            label="Export Redacted PDF"
            processingLabel="Applying redactions..."
            outputFilename={outputName}
            disabled={!file || rects.length === 0}
          />
        </div>
      </div>
    </ToolLayout>
  );
}


