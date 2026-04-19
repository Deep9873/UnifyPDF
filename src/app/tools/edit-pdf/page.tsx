"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, FileText, ZoomIn, ZoomOut } from "lucide-react";
import { PDFFont, PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { useFileStore } from "@/lib/store";

type PdfJsDoc = {
  numPages: number;
  getPage: (pageNumber: number) => Promise<any>;
};

type TextColor = { r: number; g: number; b: number };

type EditableTextItem = {
  id: string;
  page: number;
  text: string;
  nx: number;
  ny: number;
  nw: number;
  nh: number;
  relFont: number;
  color: TextColor;
  fontFamily: string;
  fontWeight: "normal" | "bold";
  fontStyle: "normal" | "italic";
  textAlign: "left" | "center" | "right";
  sourceIds: string[];
};

type TextEdit = EditableTextItem & {
  newText: string;
};

type TextFragment = {
  id: string;
  page: number;
  text: string;
  nx: number;
  ny: number;
  nw: number;
  nh: number;
  relFont: number;
  color: TextColor;
  fontFamily: string;
  fontWeight: "normal" | "bold";
  fontStyle: "normal" | "italic";
  rawX: number;
  rawWidth: number;
};

declare global {
  interface Window {
    pdfjsLib?: any;
  }
}

type BoxTextLayout = {
  lines: string[];
  fontSize: number;
  lineHeight: number;
  overflow: boolean;
};

function averageColor(colors: TextColor[]): TextColor {
  if (colors.length === 0) {
    return { r: 0, g: 0, b: 0 };
  }
  const total = colors.reduce(
    (sum, color) => ({
      r: sum.r + color.r,
      g: sum.g + color.g,
      b: sum.b + color.b,
    }),
    { r: 0, g: 0, b: 0 }
  );
  return {
    r: total.r / colors.length,
    g: total.g / colors.length,
    b: total.b / colors.length,
  };
}

function detectFontWeight(fontFamily: string) {
  return /bold|black|heavy|demi|semibold/i.test(fontFamily) ? "bold" : "normal";
}

function detectFontStyle(fontFamily: string) {
  return /italic|oblique/i.test(fontFamily) ? "italic" : "normal";
}

function chooseStandardFont(
  fontFamily: string,
  fontWeight: "normal" | "bold",
  fontStyle: "normal" | "italic"
) {
  const family = fontFamily.toLowerCase();
  const isCourier = family.includes("courier");
  const isTimes =
    family.includes("times") || family.includes("georgia") || family.includes("serif");

  if (isCourier) {
    if (fontWeight === "bold" && fontStyle === "italic") return StandardFonts.CourierBoldOblique;
    if (fontWeight === "bold") return StandardFonts.CourierBold;
    if (fontStyle === "italic") return StandardFonts.CourierOblique;
    return StandardFonts.Courier;
  }

  if (isTimes) {
    if (fontWeight === "bold" && fontStyle === "italic") return StandardFonts.TimesRomanBoldItalic;
    if (fontWeight === "bold") return StandardFonts.TimesRomanBold;
    if (fontStyle === "italic") return StandardFonts.TimesRomanItalic;
    return StandardFonts.TimesRoman;
  }

  if (fontWeight === "bold" && fontStyle === "italic") return StandardFonts.HelveticaBoldOblique;
  if (fontWeight === "bold") return StandardFonts.HelveticaBold;
  if (fontStyle === "italic") return StandardFonts.HelveticaOblique;
  return StandardFonts.Helvetica;
}

function getPreviewFontStack(fontFamily: string) {
  const family = fontFamily.toLowerCase();
  if (family.includes("courier")) return '"Courier New", Courier, monospace';
  if (family.includes("times") || family.includes("georgia") || family.includes("serif")) {
    return 'Georgia, "Times New Roman", serif';
  }
  return '"Helvetica Neue", Helvetica, Arial, sans-serif';
}

function inferTextAlign(nx: number, nw: number) {
  const center = nx + nw / 2;
  if (Math.abs(center - 0.5) <= 0.1 && nw <= 0.7) {
    return "center" as const;
  }
  if (nx >= 0.58 && nw <= 0.35) {
    return "right" as const;
  }
  return "left" as const;
}

function joinFragmentsText(parts: TextFragment[]) {
  return parts
    .sort((a, b) => a.rawX - b.rawX)
    .reduce((built, fragment, index) => {
      if (index === 0) return fragment.text;
      const previous = parts[index - 1];
      const gap = fragment.rawX - (previous.rawX + previous.rawWidth);
      const needsSpace =
        gap > Math.max(previous.rawWidth * 0.06, 2) &&
        !/[([/{-]$/.test(built) &&
        !/^[,.;:!?)}\]]/.test(fragment.text);
      return `${built}${needsSpace ? " " : ""}${fragment.text}`;
    }, "");
}

function groupFragmentsIntoEditableItems(fragments: TextFragment[]): EditableTextItem[] {
  if (fragments.length === 0) return [];

  const sorted = [...fragments].sort((a, b) => {
    if (Math.abs(a.ny - b.ny) > 0.005) return a.ny - b.ny;
    return a.rawX - b.rawX;
  });

  const lineGroups: TextFragment[][] = [];

  for (const fragment of sorted) {
    const currentGroup = lineGroups[lineGroups.length - 1];
    if (!currentGroup) {
      lineGroups.push([fragment]);
      continue;
    }

    const anchor = currentGroup[0];
    const previous = currentGroup[currentGroup.length - 1];
    const sameLine = Math.abs(fragment.ny - anchor.ny) <= Math.max(anchor.nh, fragment.nh) * 0.45;
    const similarSize = Math.abs(fragment.relFont - anchor.relFont) <= 0.01;
    const similarStyle =
      fragment.fontWeight === anchor.fontWeight &&
      fragment.fontStyle === anchor.fontStyle &&
      fragment.fontFamily === anchor.fontFamily;
    const gap = fragment.rawX - (previous.rawX + previous.rawWidth);
    const closeEnough = gap <= Math.max(previous.rawWidth * 0.35, 36);

    if (sameLine && similarSize && similarStyle && closeEnough) {
      currentGroup.push(fragment);
      continue;
    }

    lineGroups.push([fragment]);
  }

  return lineGroups.map((group, index) => {
    const sortedGroup = [...group].sort((a, b) => a.rawX - b.rawX);
    const nx = Math.min(...sortedGroup.map((item) => item.nx));
    const ny = Math.min(...sortedGroup.map((item) => item.ny));
    const right = Math.max(...sortedGroup.map((item) => item.nx + item.nw));
    const bottom = Math.max(...sortedGroup.map((item) => item.ny + item.nh));
    const first = sortedGroup[0];
    const text = joinFragmentsText(sortedGroup);

    return {
      id: [
        first.page,
        index,
        Math.round(nx * 100000),
        Math.round(ny * 100000),
        text.slice(0, 48),
      ].join(":"),
      page: first.page,
      text,
      nx,
      ny,
      nw: Math.max(0.002, right - nx),
      nh: Math.max(first.nh, bottom - ny),
      relFont: Math.max(...sortedGroup.map((item) => item.relFont)),
      color: averageColor(sortedGroup.map((item) => item.color)),
      fontFamily: first.fontFamily,
      fontWeight: first.fontWeight,
      fontStyle: first.fontStyle,
      textAlign: inferTextAlign(nx, Math.max(0.002, right - nx)),
      sourceIds: sortedGroup.map((item) => item.id),
    };
  });
}

function normalizeEditableText(value: string): string {
  return value.replace(/\r\n/g, "\n");
}

function splitTokenToWidth(token: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  if (!token) return [""];
  if (font.widthOfTextAtSize(token, fontSize) <= maxWidth) {
    return [token];
  }

  const segments: string[] = [];
  let current = "";
  for (const char of Array.from(token)) {
    const next = current + char;
    if (current && font.widthOfTextAtSize(next, fontSize) > maxWidth) {
      segments.push(current);
      current = char;
      continue;
    }
    current = next;
  }

  if (current) segments.push(current);
  return segments.length ? segments : [token];
}

function wrapTextToWidth(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  if (!text) return [];

  const normalized = normalizeEditableText(text);
  const paragraphs = normalized.split("\n");
  const lines: string[] = [];

  for (const paragraph of paragraphs) {
    if (!paragraph.trim()) {
      lines.push("");
      continue;
    }

    const words = paragraph.trim().split(/\s+/);
    let currentLine = "";

    for (const word of words) {
      const wordParts = splitTokenToWidth(word, font, fontSize, maxWidth);
      for (const part of wordParts) {
        const candidate = currentLine ? `${currentLine} ${part}` : part;
        if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
          currentLine = candidate;
          continue;
        }

        if (currentLine) {
          lines.push(currentLine);
        }
        currentLine = part;
      }
    }

    lines.push(currentLine || "");
  }

  return lines;
}

function fitTextToBox({
  text,
  font,
  preferredFontSize,
  minFontSize,
  maxWidth,
  maxHeight,
}: {
  text: string;
  font: PDFFont;
  preferredFontSize: number;
  minFontSize: number;
  maxWidth: number;
  maxHeight: number;
}): BoxTextLayout {
  if (!text) {
    return {
      lines: [],
      fontSize: preferredFontSize,
      lineHeight: preferredFontSize * 1.15,
      overflow: false,
    };
  }

  let chosen: BoxTextLayout | null = null;
  for (let size = preferredFontSize; size >= minFontSize; size -= 0.5) {
    const lines = wrapTextToWidth(text, font, size, maxWidth);
    const lineHeight = size * 1.15;
    if (lines.length * lineHeight <= maxHeight + 0.5) {
      chosen = { lines, fontSize: size, lineHeight, overflow: false };
      break;
    }
  }

  if (chosen) return chosen;

  const fontSize = minFontSize;
  const lineHeight = fontSize * 1.15;
  const lines = wrapTextToWidth(text, font, fontSize, maxWidth);
  const maxLines = Math.max(1, Math.floor(maxHeight / lineHeight));
  const clipped = lines.slice(0, maxLines);
  const overflow = lines.length > maxLines;

  if (overflow && clipped.length > 0) {
    const lastIndex = clipped.length - 1;
    const trimmed = clipped[lastIndex].trim();
    clipped[lastIndex] = trimmed ? `${trimmed.slice(0, Math.max(1, trimmed.length - 3))}...` : "...";
  }

  return {
    lines: clipped,
    fontSize,
    lineHeight,
    overflow,
  };
}

function estimatePreviewWarning(
  item: EditableTextItem | null,
  text: string,
  canvas: { width: number; height: number }
): string | null {
  if (!item || !text.trim() || !canvas.width || !canvas.height) return null;

  const boxWidth = item.nw * canvas.width;
  const boxHeight = item.nh * canvas.height;
  const fontSize = Math.max(8, item.relFont * canvas.height * 0.9);
  const charsPerLine = Math.max(1, Math.floor(boxWidth / Math.max(4, fontSize * 0.52)));
  const roughLineCount = normalizeEditableText(text)
    .split("\n")
    .reduce((count, line) => count + Math.max(1, Math.ceil(Math.max(line.length, 1) / charsPerLine)), 0);

  if (roughLineCount * fontSize * 1.15 > boxHeight * 1.1) {
    return "This replacement is dense for the original box. Review the exported PDF carefully because the layout may still tighten.";
  }

  return null;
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
        const fragments: TextFragment[] = [];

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
          const id = [pageNumber, index, Math.round(nx * 100000), raw.slice(0, 24)].join(":");
          const styleInfo = text.styles?.[t.fontName] || {};
          const fontFamily = String(styleInfo.fontFamily || t.fontName || "Helvetica");
          const fontWeight = detectFontWeight(fontFamily);
          const fontStyle = detectFontStyle(fontFamily);

          fragments.push({
            id,
            page: pageNumber,
            text: raw,
            nx,
            ny,
            nw,
            nh,
            relFont,
            color: sampleColor(x, yTop, width, height),
            fontFamily,
            fontWeight,
            fontStyle,
            rawX: x,
            rawWidth: width,
          });
        }

        if (!mounted) return;
        setPageTextItems(groupFragmentsIntoEditableItems(fragments));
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

  const liveSelectedText = selectedItem ? edits[selectedItem.id]?.newText ?? draftText : "";
  const selectedItemWarning = useMemo(
    () => estimatePreviewWarning(selectedItem, liveSelectedText, canvasSize),
    [selectedItem, liveSelectedText, canvasSize]
  );

  useEffect(() => {
    if (!selectedItem) {
      setDraftText("");
      return;
    }
    setDraftText(edits[selectedItem.id]?.newText ?? selectedItem.text);
  }, [selectedItem?.id]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedItemId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const upsertEdit = (item: EditableTextItem, nextText: string) => {
    const normalized = normalizeEditableText(nextText);
    setEdits((prev) => {
      const copy = { ...prev };
      if (normalized === item.text) {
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
    if (selectedItemId === id && selectedItem) {
      setDraftText(selectedItem.text);
    }
  };

  const handleApply = async (): Promise<Blob | null> => {
    if (!file) return null;
    const allEdits = Object.values(edits);
    if (allEdits.length === 0) return null;
    try {
      const bytes = await file.arrayBuffer();
      const pdf = await PDFDocument.load(bytes);
      const fontCache = new Map<string, PDFFont>();
      const getFont = async (edit: TextEdit) => {
        const fontKey = chooseStandardFont(edit.fontFamily, edit.fontWeight, edit.fontStyle);
        if (!fontCache.has(fontKey)) {
          fontCache.set(fontKey, await pdf.embedFont(fontKey));
        }
        return fontCache.get(fontKey)!;
      };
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
          const nextText = normalizeEditableText(item.edit.newText).trimEnd();
          if (!nextText) continue;

          const font = await getFont(item.edit);
          const preferredFontSize = Math.max(6, Math.min(42, item.edit.relFont * height * 0.88));
          const layout = fitTextToBox({
            text: nextText,
            font,
            preferredFontSize,
            minFontSize: 6,
            maxWidth: item.w,
            maxHeight: item.h,
          });

          const totalTextHeight = layout.lines.length * layout.lineHeight;
          const topPadding = Math.max(0, item.h - totalTextHeight);

          layout.lines.forEach((line, index) => {
            const lineWidth = font.widthOfTextAtSize(line, layout.fontSize);
            const lineX =
              item.edit.textAlign === "center"
                ? item.x + Math.max(0, (item.w - lineWidth) / 2)
                : item.edit.textAlign === "right"
                ? item.x + Math.max(0, item.w - lineWidth)
                : item.x;
            page.drawText(line, {
              x: lineX,
              y: item.y + item.h - topPadding - layout.fontSize - index * layout.lineHeight,
              size: layout.fontSize,
              font,
              color: rgb(item.edit.color.r, item.edit.color.g, item.edit.color.b),
              lineHeight: layout.lineHeight,
            });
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
      description="Edit visible PDF text live on the preview, preserve more of the original styling, and export updated pages."
      icon={FileText}
      color="text-indigo-600"
      bgColor="bg-indigo-50"
    >
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <div className="min-w-0 space-y-4">
          <FileUploadZone
            multiple={false}
            maxFiles={1}
            label="Drop PDF here"
            description="Click any visible text to edit that specific content"
          />

          {file && (
            <div ref={previewFocusRef} className="overflow-hidden rounded-2xl border border-gray-200 bg-white p-4">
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
                          const previewText = isSelected
                            ? draftText
                            : edited
                            ? edited.newText
                            : item.text;
                          const previewFontSize = Math.max(11, item.relFont * canvasSize.height * 0.96);
                          const previewStyle = {
                            left: `${item.nx * 100}%`,
                            top: `${item.ny * 100}%`,
                            width: `${item.nw * 100}%`,
                            height: `${item.nh * 100}%`,
                            color: `rgb(${Math.round(item.color.r * 255)}, ${Math.round(item.color.g * 255)}, ${Math.round(item.color.b * 255)})`,
                            fontSize: `${previewFontSize}px`,
                            fontFamily: getPreviewFontStack(item.fontFamily),
                            fontWeight: item.fontWeight,
                            fontStyle: item.fontStyle,
                            textAlign: item.textAlign,
                          } as const;

                          return (
                            <div key={item.id}>
                              {edited || isSelected ? (
                                <div
                                  className={`absolute z-20 overflow-hidden rounded-sm px-0.5 leading-tight ${
                                    isSelected
                                      ? "border border-blue-500 bg-white/95 shadow-[0_0_0_1px_rgba(59,130,246,0.2)]"
                                      : "border border-emerald-500/70 bg-white/95 shadow-[0_0_0_1px_rgba(255,255,255,0.65)]"
                                  }`}
                                  style={previewStyle}
                                >
                                  {isSelected ? (
                                    <textarea
                                      value={draftText}
                                      onChange={(e) => {
                                        const nextText = e.target.value;
                                        setDraftText(nextText);
                                        upsertEdit(item, nextText);
                                      }}
                                      onFocus={() => setSelectedItemId(item.id)}
                                      className="pointer-events-auto h-full w-full resize-none border-0 bg-transparent p-0 outline-none"
                                      style={{
                                        color: `rgb(${Math.round(item.color.r * 255)}, ${Math.round(item.color.g * 255)}, ${Math.round(item.color.b * 255)})`,
                                        fontSize: `${previewFontSize}px`,
                                        fontFamily: getPreviewFontStack(item.fontFamily),
                                        fontWeight: item.fontWeight,
                                        fontStyle: item.fontStyle,
                                        textAlign: item.textAlign,
                                        lineHeight: 1.15,
                                      }}
                                    />
                                  ) : (
                                    <div
                                      style={{
                                        whiteSpace: "pre-wrap",
                                        wordBreak: "break-word",
                                        lineHeight: 1.15,
                                      }}
                                    >
                                      {previewText}
                                    </div>
                                  )}
                                </div>
                              ) : null}
                              {!isSelected ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedItemId(item.id);
                                    setDraftText(edits[item.id]?.newText ?? item.text);
                                    window.setTimeout(() => {
                                      scrollToSectionIfOutside(editPanelRef.current, "start");
                                    }, 80);
                                  }}
                                  className={`pointer-events-auto absolute rounded-sm border transition ${
                                    edited
                                      ? "border-emerald-500 bg-emerald-400/20"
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
                              ) : null}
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
                  Click a highlighted text block in the preview to edit it live.
                </p>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-lg border border-gray-200 bg-gray-50 p-2 text-xs text-gray-600">
                    Original: <span className="font-semibold text-gray-800">{selectedItem.text}</span>
                  </div>
                  <div className="grid gap-2 rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs text-gray-600 sm:grid-cols-2">
                    <div>
                      <span className="font-semibold text-gray-800">Font:</span> {selectedItem.fontFamily}
                    </div>
                    <div>
                      <span className="font-semibold text-gray-800">Align:</span> {selectedItem.textAlign}
                    </div>
                    <div>
                      <span className="font-semibold text-gray-800">Weight:</span> {selectedItem.fontWeight}
                    </div>
                    <div>
                      <span className="font-semibold text-gray-800">Style:</span> {selectedItem.fontStyle}
                    </div>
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
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDraftText("");
                        upsertEdit(selectedItem, "");
                      }}
                      className="rounded-full border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-700"
                    >
                      Clear text
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftText(selectedItem.text);
                        removeEdit(selectedItem.id);
                      }}
                      className="rounded-full border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-700"
                    >
                      Restore original
                    </button>
                  </div>
                  <p className="text-xs text-gray-500">
                    Changes update live in the preview and stay queued for export automatically. This version works with grouped text blocks, stronger font matching, and better line fitting than the old fragment-by-fragment editor.
                  </p>
                  {selectedItemWarning ? (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                      {selectedItemWarning}
                    </div>
                  ) : null}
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
                      <span className="font-semibold">{edit.newText || "(cleared)"}</span>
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
