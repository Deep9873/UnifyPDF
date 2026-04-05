"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, FileText, ZoomIn, ZoomOut } from "lucide-react";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { useFileStore } from "@/lib/store";

type PdfJsDoc = {
  numPages: number;
  getPage: (pageNumber: number) => Promise<any>;
};

type EditableTextItem = {
  id: string;
  page: number;
  text: string;
  nx: number;
  ny: number;
  nw: number;
  nh: number;
  relFont: number;
  color: { r: number; g: number; b: number };
};

type TextEdit = EditableTextItem & {
  newText: string;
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

export default function EditPdfPage() {
  const { files, activeIndex } = useFileStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const previewScrollRef = useRef<HTMLDivElement>(null);
  const previewFocusRef = useRef<HTMLDivElement>(null);
  const editPanelRef = useRef<HTMLDivElement>(null);
  const [pdfDoc, setPdfDoc] = useState<PdfJsDoc | null>(null);
  const [pageCount, setPageCount] = useState(1);
  const [pageNumber, setPageNumber] = useState(1);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [pageTextItems, setPageTextItems] = useState<EditableTextItem[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState("");
  const [edits, setEdits] = useState<Record<string, TextEdit>>({});
  const [zoom, setZoom] = useState(1);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const RENDER_SCALE = 1.35;

  const file = files[activeIndex]?.file || null;
  const scrollToSectionIfOutside = (
    target: HTMLElement | null,
    block: ScrollLogicalPosition = "start"
  ) => {
    if (!target) return;
    const rect = target.getBoundingClientRect();
    const outsideViewport = rect.top < 0 || rect.bottom > window.innerHeight;
    if (!outsideViewport) return;
    target.scrollIntoView({ behavior: "smooth", block });
  };

  const outputName = useMemo(() => {
    const sourceName = files[activeIndex]?.name || "document.pdf";
    return `${sourceName.replace(/\.pdf$/i, "")}-edited.pdf`;
  }, [files, activeIndex]);

  useEffect(() => {
    setPdfDoc(null);
    setPageCount(1);
    setPageNumber(1);
    setPageTextItems([]);
    setSelectedItemId(null);
    setDraftText("");
    setEdits({});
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
      scrollToSectionIfOutside(previewFocusRef.current, "start");
    }, 180);
    return () => {
      window.clearTimeout(timer);
    };
  }, [file?.name, file?.size, file?.lastModified]);

  useEffect(() => {
    if (!selectedItemId) return;
    const timer = window.setTimeout(() => {
      scrollToSectionIfOutside(editPanelRef.current, "start");
    }, 120);
    return () => window.clearTimeout(timer);
  }, [selectedItemId]);

  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;
    let mounted = true;
    const renderPage = async () => {
      setLoadingPreview(true);
      setPreviewError(null);
      try {
        const pdfjsLib = await ensurePdfJs();
        const page = await pdfDoc.getPage(pageNumber);
        const viewport = page.getViewport({ scale: RENDER_SCALE });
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

        const text = await page.getTextContent();
        const items: EditableTextItem[] = [];

        const sampleColor = (x: number, yTop: number, width: number, height: number) => {
          const sampleX = Math.max(0, Math.min(canvas.width - 1, Math.round(x + width / 2)));
          const sampleY = Math.max(0, Math.min(canvas.height - 1, Math.round(yTop + height / 2)));
          const pixel = ctx.getImageData(sampleX, sampleY, 1, 1).data;
          return {
            r: pixel[0] / 255,
            g: pixel[1] / 255,
            b: pixel[2] / 255,
          };
        };

        for (const [index, t] of (text.items as Array<any>).entries()) {
          const raw = String(t.str || "");
          if (!raw.trim()) continue;

          const tx = pdfjsLib.Util.transform(viewport.transform, t.transform);
          const fontHeight = Math.max(8, Math.sqrt(tx[2] * tx[2] + tx[3] * tx[3]));
          const x = tx[4];
          const yTop = tx[5] - fontHeight;
          const width = Math.max(4, t.width * viewport.scale);
          const height = Math.max(8, fontHeight);

          const nx = Math.max(0, Math.min(1, x / viewport.width));
          const ny = Math.max(0, Math.min(1, yTop / viewport.height));
          const nw = Math.max(0.002, Math.min(1, width / viewport.width));
          const nh = Math.max(0.004, Math.min(1, height / viewport.height));
          const relFont = Math.max(0.004, Math.min(0.08, fontHeight / viewport.height));
          const id = [
            pageNumber,
            index,
            Math.round(nx * 100000),
            Math.round(ny * 100000),
            Math.round(nw * 100000),
            Math.round(nh * 100000),
            raw.slice(0, 24),
          ].join(":");

          items.push({
            id,
            page: pageNumber,
            text: raw,
            nx,
            ny,
            nw,
            nh,
            relFont,
            color: sampleColor(x, yTop, width, height),
          });
        }

        if (!mounted) return;
        setPageTextItems(items);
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

  const selectedItem = useMemo(() => {
    if (!selectedItemId) return null;
    return pageTextItems.find((i) => i.id === selectedItemId) || null;
  }, [pageTextItems, selectedItemId]);

  const liveSelectedText = selectedItem
    ? (edits[selectedItem.id]?.newText ?? draftText.trim()) || selectedItem.text
    : "";

  useEffect(() => {
    if (!selectedItem) {
      setDraftText("");
      return;
    }
    setDraftText(edits[selectedItem.id]?.newText || selectedItem.text);
  }, [selectedItem, edits]);

  const upsertEdit = (item: EditableTextItem, nextText: string) => {
    const normalized = nextText.trim();
    setEdits((prev) => {
      const copy = { ...prev };
      if (!normalized || normalized === item.text) {
        delete copy[item.id];
        return copy;
      }
      copy[item.id] = {
        ...item,
        newText: normalized,
      };
      return copy;
    });
  };

  const removeEdit = (id: string) => {
    setEdits((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  };

  const handleApply = async (): Promise<Blob | null> => {
    if (!file) return null;
    const allEdits = Object.values(edits);
    if (allEdits.length === 0) return null;
    try {
      const bytes = await file.arrayBuffer();
      const pdf = await PDFDocument.load(bytes);
      const font = await pdf.embedFont(StandardFonts.Helvetica);
      const editsByPage = new Map<number, TextEdit[]>();
      for (const edit of allEdits) {
        const bucket = editsByPage.get(edit.page) || [];
        bucket.push(edit);
        editsByPage.set(edit.page, bucket);
      }

      for (const [pageNumberForEdit, pageEdits] of editsByPage.entries()) {
        const page = pdf.getPage(pageNumberForEdit - 1);
        const width = page.getWidth();
        const height = page.getHeight();
        const positioned = pageEdits.map((edit) => {
          const x = edit.nx * width;
          const yTop = edit.ny * height;
          const w = Math.max(1, edit.nw * width);
          const h = Math.max(1, edit.nh * height);
          const y = height - (yTop + h);
          return { edit, x, y, w, h };
        });

        for (const item of positioned) {
          page.drawRectangle({
            x: Math.max(0, item.x - 0.5),
            y: Math.max(0, item.y - 0.5),
            width: Math.min(width, item.w + 1),
            height: Math.min(height, item.h + 1),
            color: rgb(1, 1, 1),
            opacity: 1,
          });
        }

        for (const item of positioned) {
          let fontSize = Math.max(6, Math.min(42, item.edit.relFont * height * 0.88));
          const textWidth = font.widthOfTextAtSize(item.edit.newText, fontSize);
          if (textWidth > item.w && textWidth > 0) {
            fontSize = Math.max(6, fontSize * (item.w / textWidth));
          }

          page.drawText(item.edit.newText, {
            x: item.x,
            y: item.y + Math.max(0, (item.h - fontSize) * 0.2),
            size: fontSize,
            font,
            color: rgb(item.edit.color.r, item.edit.color.g, item.edit.color.b),
          });
        }
      }

      const out = await pdf.save();
      return new Blob([out.buffer as ArrayBuffer], { type: "application/pdf" });
    } catch (error) {
      console.error("Edit PDF apply failed:", error);
      return null;
    }
  };

  const openPreviewInNewTab = async () => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    window.open(url, "_blank", "noopener,noreferrer");
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  return (
    <ToolLayout
      title="Edit PDF"
      description="Select existing text on any page, edit it, and export an updated PDF."
      icon={FileText}
      color="text-indigo-600"
      bgColor="bg-indigo-50"
    >
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="min-w-0 space-y-4">
          <FileUploadZone
            multiple={false}
            maxFiles={1}
            label="Drop PDF here"
            description="Click any visible text to edit that specific content"
          />

          {file && (
            <div ref={previewFocusRef} className="rounded-2xl border border-gray-200 bg-white p-4">
              <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm font-semibold text-gray-800">Interactive Editor</div>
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
                    onClick={openPreviewInNewTab}
                    className="rounded-lg border border-gray-200 bg-white p-1.5"
                    aria-label="Open original PDF in new tab"
                  >
                    <ExternalLink className="h-4 w-4" />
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
                <div
                  ref={previewScrollRef}
                  className="relative max-w-full overflow-auto rounded-xl border border-gray-200 bg-gray-50"
                  style={{ maxHeight: "75vh" }}
                >
                  <div
                    className="relative"
                    style={{
                      width: canvasSize.width ? Math.max(canvasSize.width * zoom, 320) : 320,
                      height: canvasSize.height ? canvasSize.height * zoom : undefined,
                    }}
                  >
                    <div
                      className="absolute left-0 top-0 origin-top-left"
                      style={{
                        width: canvasSize.width || undefined,
                        height: canvasSize.height || undefined,
                        transform: `scale(${zoom})`,
                      }}
                    >
                      <canvas
                        ref={canvasRef}
                        className="block"
                        style={{
                          width: canvasSize.width || undefined,
                          height: canvasSize.height || undefined,
                        }}
                      />
                      <div className="pointer-events-none absolute inset-0">
                      {pageTextItems.map((item) => {
                        const edited = edits[item.id];
                        const isSelected = item.id === selectedItemId;
                        const previewText =
                          item.id === selectedItemId
                            ? liveSelectedText || item.text
                            : edited?.newText || item.text;
                        return (
                          <div key={item.id}>
                            {edited || isSelected ? (
                              <div
                                className="pointer-events-none absolute overflow-hidden rounded-sm bg-white/95 px-0.5 leading-tight"
                                style={{
                                  left: `${item.nx * 100}%`,
                                  top: `${item.ny * 100}%`,
                                  width: `${item.nw * 100}%`,
                                  height: `${item.nh * 100}%`,
                                  color: `rgb(${Math.round(item.color.r * 255)}, ${Math.round(item.color.g * 255)}, ${Math.round(item.color.b * 255)})`,
                                  fontSize: `${item.relFont * canvasSize.height}px`,
                                }}
                              >
                                {previewText}
                              </div>
                            ) : null}
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedItemId(item.id);
                                window.setTimeout(() => {
                                  scrollToSectionIfOutside(editPanelRef.current, "start");
                                }, 80);
                              }}
                              className={`pointer-events-auto absolute rounded-sm border transition ${
                                edited
                                  ? "border-emerald-500 bg-emerald-400/20"
                                  : isSelected
                                  ? "border-blue-500 bg-blue-300/20"
                                  : "border-transparent bg-transparent hover:border-blue-300 hover:bg-blue-200/15"
                              }`}
                              style={{
                                left: `${item.nx * 100}%`,
                                top: `${item.ny * 100}%`,
                                width: `${item.nw * 100}%`,
                                height: `${item.nh * 100}%`,
                              }}
                              aria-label={`Edit text: ${item.text}`}
                            />
                          </div>
                        );
                      })}
                      </div>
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
          {file ? (
            <div ref={editPanelRef} className="rounded-2xl border border-gray-200 bg-white p-4">
              <p className="text-sm font-semibold text-gray-800 mb-2">Selected Text</p>
              {!selectedItem ? (
                <p className="text-sm text-gray-500">
                  Click on highlighted text in preview to start editing.
                </p>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-lg border border-gray-200 bg-gray-50 p-2 text-xs text-gray-600">
                    Original: <span className="font-semibold text-gray-800">{selectedItem.text}</span>
                  </div>
                  <textarea
                    value={draftText}
                    onChange={(e) => {
                      const nextText = e.target.value;
                      setDraftText(nextText);
                      if (selectedItem) {
                        upsertEdit(selectedItem, nextText);
                      }
                    }}
                    rows={3}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-400"
                  />
                  <p className="text-xs text-gray-500">
                    Changes appear live in the preview and stay queued for export automatically.
                  </p>
                </div>
              )}
            </div>
          ) : null}

          <div className="rounded-2xl border border-gray-200 bg-white p-4">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-semibold text-gray-800">Pending Edits</p>
              <span className="text-xs font-semibold text-primary-600">{Object.keys(edits).length}</span>
            </div>
            {Object.values(edits).length === 0 ? (
              <p className="text-sm text-gray-500">No edits saved yet.</p>
            ) : (
              <ul className="max-h-56 space-y-2 overflow-auto">
                {Object.values(edits).map((edit) => (
                  <li key={edit.id} className="rounded-lg border border-gray-200 bg-gray-50 p-2">
                    <p className="text-[11px] text-gray-500">Page {edit.page}</p>
                    <p className="text-xs text-gray-700 line-clamp-2">
                      {edit.text}
                      {" -> "}
                      <span className="font-semibold">{edit.newText}</span>
                    </p>
                    <button
                      onClick={() => removeEdit(edit.id)}
                      className="mt-1 text-[11px] font-semibold text-red-600"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <ProcessButton
            onProcess={handleApply}
            label="Export Edited PDF"
            processingLabel="Applying text edits..."
            outputFilename={outputName}
            disabled={!file || Object.keys(edits).length === 0}
          />
        </div>
      </div>
    </ToolLayout>
  );
}
