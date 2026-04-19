"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  PenTool,
  Type,
  Upload,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { PDFFont, PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { cn, formatFileSize } from "@/lib/utils";
import { loadEditPdfSource } from "@/lib/client/edit-pdf-workspace";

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

type WorkspacePanel = "replace" | "text" | "image" | "signature";

type OverlayLayer = {
  id: string;
  page: number;
  type: "text" | "image" | "signature";
  nx: number;
  ny: number;
  nw: number;
  nh: number;
  text?: string;
  src?: string;
  color: TextColor;
  fontSize: number;
  fontWeight: "normal" | "bold";
  fontStyle: "normal" | "italic";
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

function dataUrlToUint8Array(dataUrl: string) {
  const [meta, base64] = dataUrl.split(",", 2);
  const mime = /data:(.*?);base64/.exec(meta || "")?.[1] || "application/octet-stream";
  const binary = atob(base64 || "");
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return { bytes, mime };
}

function colorToHex(color: TextColor) {
  const toHex = (value: number) =>
    Math.max(0, Math.min(255, Math.round(value * 255))).toString(16).padStart(2, "0");
  return `#${toHex(color.r)}${toHex(color.g)}${toHex(color.b)}`;
}

function hexToTextColor(hex: string): TextColor {
  const safe = /^#[0-9a-f]{6}$/i.test(hex) ? hex : "#111827";
  return {
    r: parseInt(safe.slice(1, 3), 16) / 255,
    g: parseInt(safe.slice(3, 5), 16) / 255,
    b: parseInt(safe.slice(5, 7), 16) / 255,
  };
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
  return (
    <Suspense fallback={<EditPdfWorkspaceFallback />}>
      <EditPdfWorkspace />
    </Suspense>
  );
}

function EditPdfWorkspaceFallback() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 p-4">
      <div className="grid min-h-[40vh] w-full max-w-2xl place-items-center rounded-3xl border border-slate-200 bg-white text-sm text-slate-500 shadow-xl">
        Loading editor workspace...
      </div>
    </main>
  );
}

function EditPdfWorkspace() {
  const searchParams = useSearchParams();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const previewScrollRef = useRef<HTMLDivElement>(null);
  const previewFocusRef = useRef<HTMLDivElement>(null);
  const editPanelRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const signatureInputRef = useRef<HTMLInputElement>(null);
  const signatureCanvasRef = useRef<HTMLCanvasElement>(null);
  const [pdfDoc, setPdfDoc] = useState<PdfJsDoc | null>(null);
  const [pageCount, setPageCount] = useState(1);
  const [pageNumber, setPageNumber] = useState(1);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [loadingSource, setLoadingSource] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [pageTextItems, setPageTextItems] = useState<EditableTextItem[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState("");
  const [edits, setEdits] = useState<Record<string, TextEdit>>({});
  const [activePanel, setActivePanel] = useState<WorkspacePanel>("replace");
  const [layers, setLayers] = useState<OverlayLayer[]>([]);
  const [activeLayerId, setActiveLayerId] = useState<string | null>(null);
  const [signatureMode, setSignatureMode] = useState<"draw" | "type" | "upload">("draw");
  const [typedSignature, setTypedSignature] = useState("");
  const [signatureInkColor, setSignatureInkColor] = useState("#111827");
  const [signatureDrawn, setSignatureDrawn] = useState<string | null>(null);
  const [isDrawingSignature, setIsDrawingSignature] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const RENDER_SCALE = 1.35;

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
    const sourceName = file?.name || "document.pdf";
    return `${sourceName.replace(/\.pdf$/i, "")}-edited.pdf`;
  }, [file]);

  useEffect(() => {
    setPdfDoc(null);
    setPageCount(1);
    setPageNumber(1);
    setPageTextItems([]);
    setSelectedItemId(null);
    setDraftText("");
    setEdits({});
    setLayers([]);
    setActiveLayerId(null);
    setZoom(1);
    setCanvasSize({ width: 0, height: 0 });
  }, [file]);

  useEffect(() => {
    const sourceId = searchParams.get("id");
    if (!sourceId) {
      setWorkspaceError("No editing session was provided.");
      setLoadingSource(false);
      return;
    }

    let mounted = true;
    const run = async () => {
      setLoadingSource(true);
      setWorkspaceError(null);
      try {
        const stored = await loadEditPdfSource(sourceId);
        if (!stored) {
          throw new Error("This editing session is missing or has expired. Reopen the PDF from the Edit PDF tool.");
        }
        const loadedFile = new File([stored.file], stored.name, {
          type: "application/pdf",
          lastModified: stored.createdAt,
        });
        if (!mounted) return;
        setFile(loadedFile);
      } catch (error) {
        if (!mounted) return;
        setWorkspaceError(
          error instanceof Error ? error.message : "Unable to load the editing session."
        );
      } finally {
        if (mounted) setLoadingSource(false);
      }
    };

    run();
    return () => {
      mounted = false;
    };
  }, [searchParams]);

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
  const activeLayer = useMemo(
    () => layers.find((layer) => layer.id === activeLayerId) || null,
    [layers, activeLayerId]
  );
  const currentPageLayers = useMemo(
    () => layers.filter((layer) => layer.page === pageNumber),
    [layers, pageNumber]
  );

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

  const createLayer = (layer: Omit<OverlayLayer, "id">) => {
    const id = `layer-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setLayers((prev) => [...prev, { ...layer, id }]);
    setActiveLayerId(id);
    return id;
  };

  const updateLayer = (id: string, patch: Partial<OverlayLayer>) => {
    setLayers((prev) => prev.map((layer) => (layer.id === id ? { ...layer, ...patch } : layer)));
  };

  const removeLayer = (id: string) => {
    setLayers((prev) => prev.filter((layer) => layer.id !== id));
    if (activeLayerId === id) setActiveLayerId(null);
  };

  const addTextLayer = () => {
    createLayer({
      page: pageNumber,
      type: "text",
      nx: 0.18,
      ny: 0.18,
      nw: 0.3,
      nh: 0.08,
      text: "New text",
      color: { r: 0.067, g: 0.094, b: 0.153 },
      fontSize: 22,
      fontWeight: "normal",
      fontStyle: "normal",
    });
  };

  const addImageLayer = (dataUrl: string, type: "image" | "signature") => {
    createLayer({
      page: pageNumber,
      type,
      nx: 0.2,
      ny: 0.24,
      nw: 0.24,
      nh: 0.14,
      src: dataUrl,
      color: { r: 0, g: 0, b: 0 },
      fontSize: 18,
      fontWeight: "normal",
      fontStyle: "normal",
    });
  };

  const addTypedSignatureLayer = () => {
    if (!typedSignature.trim()) return;
    createLayer({
      page: pageNumber,
      type: "signature",
      nx: 0.2,
      ny: 0.24,
      nw: 0.28,
      nh: 0.08,
      text: typedSignature.trim(),
      color: {
        r: parseInt(signatureInkColor.slice(1, 3), 16) / 255,
        g: parseInt(signatureInkColor.slice(3, 5), 16) / 255,
        b: parseInt(signatureInkColor.slice(5, 7), 16) / 255,
      },
      fontSize: 28,
      fontWeight: "normal",
      fontStyle: "italic",
    });
  };

  const handleApply = async (): Promise<Blob | null> => {
    if (!file) return null;
    const allEdits = Object.values(edits);
    const allLayers = [...layers];
    if (allEdits.length === 0 && allLayers.length === 0) return null;
    try {
      const bytes = await file.arrayBuffer();
      const pdf = await PDFDocument.load(bytes);
      const fontCache = new Map<string, PDFFont>();
      const getFont = async (style: {
        fontFamily?: string;
        fontWeight: "normal" | "bold";
        fontStyle: "normal" | "italic";
      }) => {
        const fontKey = chooseStandardFont(
          style.fontFamily || "Helvetica",
          style.fontWeight,
          style.fontStyle
        );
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

      for (let pageIndex = 0; pageIndex < pdf.getPageCount(); pageIndex += 1) {
        const pageNumberForEdit = pageIndex + 1;
        const page = pdf.getPage(pageIndex);
        const width = page.getWidth();
        const height = page.getHeight();
        const pageEdits = editsByPage.get(pageNumberForEdit) || [];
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

        const pageLayers = allLayers.filter((layer) => layer.page === pageNumberForEdit);
        for (const layer of pageLayers) {
          const x = layer.nx * width;
          const yTop = layer.ny * height;
          const layerWidth = Math.max(8, layer.nw * width);
          const layerHeight = Math.max(8, layer.nh * height);
          const y = height - (yTop + layerHeight);

          if (layer.src) {
            const { bytes: imageBytes, mime } = dataUrlToUint8Array(layer.src);
            const image = mime.includes("png")
              ? await pdf.embedPng(imageBytes)
              : await pdf.embedJpg(imageBytes);
            page.drawImage(image, { x, y, width: layerWidth, height: layerHeight });
          } else if (layer.text?.trim()) {
            const font = await getFont({
              fontFamily: layer.type === "signature" ? "Times New Roman" : "Helvetica",
              fontWeight: layer.fontWeight,
              fontStyle: layer.fontStyle,
            });
            const layout = fitTextToBox({
              text: layer.text,
              font,
              preferredFontSize: layer.fontSize,
              minFontSize: 8,
              maxWidth: layerWidth,
              maxHeight: layerHeight,
            });
            layout.lines.forEach((line, index) => {
              page.drawText(line, {
                x,
                y: y + layerHeight - layout.fontSize - index * layout.lineHeight,
                size: layout.fontSize,
                font,
                color: rgb(layer.color.r, layer.color.g, layer.color.b),
                lineHeight: layout.lineHeight,
              });
            });
          }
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

  const downloadResult = async () => {
    const blob = await handleApply();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = outputName;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  };

  const handleLayerPointerDown = (event: React.PointerEvent<HTMLDivElement>, layerId: string) => {
    event.preventDefault();
    const bounds = previewScrollRef.current?.getBoundingClientRect();
    const currentLayer = layers.find((layer) => layer.id === layerId);
    if (!bounds || !currentLayer) return;
    setActiveLayerId(layerId);
    const originX = event.clientX;
    const originY = event.clientY;

    const move = (moveEvent: PointerEvent) => {
      const surfaceWidth = canvasSize.width ? canvasSize.width * zoom : bounds.width;
      const surfaceHeight = canvasSize.height ? canvasSize.height * zoom : bounds.height;
      const dx = (moveEvent.clientX - originX) / Math.max(1, surfaceWidth);
      const dy = (moveEvent.clientY - originY) / Math.max(1, surfaceHeight);
      updateLayer(layerId, {
        nx: Math.max(0, Math.min(0.95, currentLayer.nx + dx)),
        ny: Math.max(0, Math.min(0.95, currentLayer.ny + dy)),
      });
    };

    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
  };

  const startSignatureDraw = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = signatureCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.strokeStyle = signatureInkColor;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(event.clientX - rect.left, event.clientY - rect.top);
    setIsDrawingSignature(true);
  };

  const moveSignatureDraw = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingSignature) return;
    const canvas = signatureCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.lineTo(event.clientX - rect.left, event.clientY - rect.top);
    ctx.stroke();
    setSignatureDrawn(canvas.toDataURL("image/png"));
  };

  const stopSignatureDraw = () => {
    setIsDrawingSignature(false);
    const canvas = signatureCanvasRef.current;
    if (canvas) setSignatureDrawn(canvas.toDataURL("image/png"));
  };

  return (
    <main className="min-h-screen bg-[#eef2f7] text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 px-3 py-3 shadow-sm backdrop-blur md:px-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/edit-pdf"
              className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-slate-400"
            >
              Back
            </Link>
            <div className="grid h-8 w-8 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
              <FileText className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-black text-slate-950 md:text-base">Edit PDF Workspace</h1>
              <p className="truncate text-xs text-slate-500">
                {file ? `${file.name} - ${formatFileSize(file.size)}` : "Text, image, and signature editing"}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setZoom((value) => Math.max(0.7, Number((value - 0.15).toFixed(2))))}
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:border-slate-400"
              aria-label="Zoom out"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="min-w-[56px] text-center text-xs font-bold text-slate-600">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom((value) => Math.min(3, Number((value + 0.15).toFixed(2))))}
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:border-slate-400"
              aria-label="Zoom in"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              onClick={openPreviewInNewTab}
              disabled={!file}
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:border-slate-400 disabled:opacity-50"
              aria-label="Open original PDF in new tab"
            >
              <ExternalLink className="h-4 w-4" />
            </button>
            <button
              onClick={downloadResult}
              disabled={!file || (Object.keys(edits).length === 0 && layers.length === 0)}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2 text-xs font-black text-white shadow-lg shadow-slate-900/10 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Download className="h-4 w-4" />
              Export PDF
            </button>
          </div>
        </div>
      </header>
      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(event) => {
          const selected = event.target.files?.[0];
          if (!selected) return;
          const reader = new FileReader();
          reader.onload = () => addImageLayer(reader.result as string, "image");
          reader.readAsDataURL(selected);
          event.currentTarget.value = "";
        }}
      />
      <input
        ref={signatureInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(event) => {
          const selected = event.target.files?.[0];
          if (!selected) return;
          const reader = new FileReader();
          reader.onload = () => addImageLayer(reader.result as string, "signature");
          reader.readAsDataURL(selected);
          event.currentTarget.value = "";
        }}
      />

      {loadingSource ? (
        <div className="mx-auto mt-6 grid min-h-[40vh] max-w-2xl place-items-center rounded-3xl border border-slate-200 bg-white text-sm text-slate-500 shadow-xl">
          Loading editor workspace...
        </div>
      ) : workspaceError ? (
        <div className="mx-auto mt-6 max-w-2xl rounded-3xl border border-rose-200 bg-rose-50 p-6 text-rose-700">
          <h2 className="text-lg font-bold">Editor session unavailable</h2>
          <p className="mt-3 text-sm leading-6">{workspaceError}</p>
          <Link href="/edit-pdf" className="mt-4 inline-flex rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
            Reopen Edit PDF
          </Link>
        </div>
      ) : (
      <>
      <div className="grid min-h-[calc(100vh-76px)] grid-cols-1 gap-4 p-3 pb-24 md:p-5 xl:grid-cols-[minmax(0,1fr)_390px] xl:pb-5">
        <div className="min-w-0 space-y-4">
          {file && (
            <div ref={previewFocusRef} className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-3 shadow-xl shadow-slate-200/70 md:p-4">
              <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-sm font-semibold text-gray-800">Interactive Editor Workspace</div>
                  <div className="text-xs text-gray-500">{file.name} - {formatFileSize(file.size)}</div>
                </div>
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
                  <button
                    onClick={downloadResult}
                    disabled={!file || (Object.keys(edits).length === 0 && layers.length === 0)}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Download className="h-4 w-4" />
                      Export PDF
                    </span>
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
                  className="relative h-[calc(100vh-218px)] min-h-[440px] max-w-full overflow-auto rounded-2xl border border-slate-200 bg-[radial-gradient(circle_at_1px_1px,#d7dde8_1px,transparent_0)] [background-size:22px_22px]"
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

                        {currentPageLayers.map((layer) => (
                          <div
                            key={layer.id}
                            onPointerDown={(event) => handleLayerPointerDown(event, layer.id)}
                            onClick={() => setActiveLayerId(layer.id)}
                            className={cn(
                              "absolute z-30 cursor-move touch-none overflow-hidden rounded-lg",
                              activeLayerId === layer.id ? "ring-2 ring-sky-400" : "ring-1 ring-slate-300/60"
                            )}
                            style={{
                              left: `${layer.nx * 100}%`,
                              top: `${layer.ny * 100}%`,
                              width: `${layer.nw * 100}%`,
                              height: `${layer.nh * 100}%`,
                              background: layer.src ? "transparent" : "rgba(255,255,255,0.92)",
                            }}
                          >
                            {layer.src ? (
                              <img src={layer.src} alt="" className="h-full w-full object-contain" />
                            ) : (
                              <div
                                className="h-full w-full px-2 py-1 leading-tight"
                                style={{
                                  color: `rgb(${Math.round(layer.color.r * 255)}, ${Math.round(layer.color.g * 255)}, ${Math.round(layer.color.b * 255)})`,
                                  fontSize: `${layer.fontSize}px`,
                                  fontStyle: layer.fontStyle,
                                  fontWeight: layer.fontWeight,
                                  fontFamily:
                                    layer.type === "signature"
                                      ? 'Georgia, "Times New Roman", serif'
                                      : '"Helvetica Neue", Helvetica, Arial, sans-serif',
                                }}
                              >
                                {layer.text}
                              </div>
                            )}
                          </div>
                        ))}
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

        <div className="min-w-0 space-y-4 xl:sticky xl:top-[92px] xl:max-h-[calc(100vh-112px)] xl:overflow-auto">
          {file ? (
            <div ref={editPanelRef} className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-200/70">
              <div className="flex flex-wrap gap-2">
                {([
                  { id: "replace", label: "Replace", icon: FileText },
                  { id: "text", label: "Text", icon: Type },
                  { id: "image", label: "Image", icon: ImageIcon },
                  { id: "signature", label: "Sign", icon: PenTool },
                ] as const).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActivePanel(item.id)}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold",
                      activePanel === item.id
                        ? "bg-slate-900 text-white"
                        : "border border-gray-200 bg-white text-gray-700"
                    )}
                  >
                    <item.icon className="h-3.5 w-3.5" />
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="mt-4 space-y-3">
                {activePanel === "replace" ? (
                  !selectedItem ? (
                    <p className="text-sm text-gray-500">Click a highlighted text block in the preview to edit it live.</p>
                  ) : (
                    <div className="space-y-3">
                      <div className="rounded-lg border border-gray-200 bg-gray-50 p-2 text-xs text-gray-600">
                        Original: <span className="font-semibold text-gray-800">{selectedItem.text}</span>
                      </div>
                      <div className="grid gap-2 rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs text-gray-600 sm:grid-cols-2">
                        <div><span className="font-semibold text-gray-800">Font:</span> {selectedItem.fontFamily}</div>
                        <div><span className="font-semibold text-gray-800">Align:</span> {selectedItem.textAlign}</div>
                        <div><span className="font-semibold text-gray-800">Weight:</span> {selectedItem.fontWeight}</div>
                        <div><span className="font-semibold text-gray-800">Style:</span> {selectedItem.fontStyle}</div>
                      </div>
                      <textarea
                        value={draftText}
                        onChange={(e) => {
                          const nextText = e.target.value;
                          setDraftText(nextText);
                          upsertEdit(selectedItem, nextText);
                        }}
                        rows={4}
                        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-400"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => { setDraftText(""); upsertEdit(selectedItem, ""); }} className="rounded-full border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-700">
                          Clear text
                        </button>
                        <button type="button" onClick={() => { setDraftText(selectedItem.text); removeEdit(selectedItem.id); }} className="rounded-full border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-700">
                          Restore original
                        </button>
                      </div>
                      {selectedItemWarning ? (
                        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">{selectedItemWarning}</div>
                      ) : null}
                    </div>
                  )
                ) : null}

                {activePanel === "text" ? (
                  <div className="space-y-3">
                    <p className="text-sm text-gray-600">Add a movable text box on the current page.</p>
                    <button onClick={addTextLayer} className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
                      Add text box
                    </button>
                  </div>
                ) : null}

                {activePanel === "image" ? (
                  <div className="space-y-3">
                    <p className="text-sm text-gray-600">Upload an image and place it on the current page.</p>
                    <button onClick={() => imageInputRef.current?.click()} className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
                      <span className="inline-flex items-center gap-2"><Upload className="h-4 w-4" />Upload image</span>
                    </button>
                  </div>
                ) : null}

                {activePanel === "signature" ? (
                  <div className="space-y-3">
                    <div className="flex gap-2">
                      {(["draw", "type", "upload"] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setSignatureMode(mode)}
                          className={cn(
                            "rounded-full px-3 py-1 text-xs font-semibold capitalize",
                            signatureMode === mode ? "bg-slate-900 text-white" : "border border-gray-200 bg-white text-gray-700"
                          )}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>

                    {signatureMode === "draw" ? (
                      <>
                        <canvas
                          ref={signatureCanvasRef}
                          width={320}
                          height={130}
                          onPointerDown={startSignatureDraw}
                          onPointerMove={moveSignatureDraw}
                          onPointerUp={stopSignatureDraw}
                          onPointerLeave={stopSignatureDraw}
                          className="w-full rounded-2xl border border-gray-200 bg-white"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const canvas = signatureCanvasRef.current;
                              const ctx = canvas?.getContext("2d");
                              if (canvas && ctx) {
                                ctx.clearRect(0, 0, canvas.width, canvas.height);
                                setSignatureDrawn(null);
                              }
                            }}
                            className="rounded-full border border-gray-300 px-3 py-1 text-xs font-semibold text-gray-700"
                          >
                            Clear
                          </button>
                          <button
                            type="button"
                            disabled={!signatureDrawn}
                            onClick={() => signatureDrawn && addImageLayer(signatureDrawn, "signature")}
                            className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white disabled:opacity-50"
                          >
                            Place signature
                          </button>
                        </div>
                      </>
                    ) : null}

                    {signatureMode === "type" ? (
                      <>
                        <input
                          value={typedSignature}
                          onChange={(event) => setTypedSignature(event.target.value)}
                          className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-400"
                          placeholder="Type signer name"
                        />
                        <input
                          type="color"
                          value={signatureInkColor}
                          onChange={(event) => setSignatureInkColor(event.target.value)}
                          className="h-10 w-16 rounded-xl border border-gray-200 bg-white p-1"
                        />
                        <button onClick={addTypedSignatureLayer} className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
                          Place typed signature
                        </button>
                      </>
                    ) : null}

                    {signatureMode === "upload" ? (
                      <button onClick={() => signatureInputRef.current?.click()} className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
                        Upload signature image
                      </button>
                    ) : null}
                  </div>
                ) : null}

                {activeLayer ? (
                  <div className="rounded-2xl border border-gray-200 bg-gray-50 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-sm font-semibold text-gray-800">Selected Layer</p>
                      <button onClick={() => removeLayer(activeLayer.id)} className="text-xs font-semibold text-red-600">
                        Remove
                      </button>
                    </div>
                    {activeLayer.text !== undefined ? (
                      <textarea
                        value={activeLayer.text}
                        onChange={(event) => updateLayer(activeLayer.id, { text: event.target.value })}
                        rows={3}
                        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none focus:border-primary-400"
                      />
                    ) : (
                      <p className="text-sm text-gray-500">Image layer selected. Drag it on the preview to reposition.</p>
                    )}
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      <label className="text-xs text-gray-500">
                        Width
                        <input type="range" min="0.08" max="0.8" step="0.01" value={activeLayer.nw} onChange={(e) => updateLayer(activeLayer.id, { nw: Number(e.target.value) })} className="mt-2 w-full" />
                      </label>
                      <label className="text-xs text-gray-500">
                        Height
                        <input type="range" min="0.04" max="0.5" step="0.01" value={activeLayer.nh} onChange={(e) => updateLayer(activeLayer.id, { nh: Number(e.target.value) })} className="mt-2 w-full" />
                      </label>
                      <label className="text-xs text-gray-500">
                        Horizontal
                        <input type="range" min="0" max="0.92" step="0.005" value={activeLayer.nx} onChange={(e) => updateLayer(activeLayer.id, { nx: Number(e.target.value) })} className="mt-2 w-full" />
                      </label>
                      <label className="text-xs text-gray-500">
                        Vertical
                        <input type="range" min="0" max="0.92" step="0.005" value={activeLayer.ny} onChange={(e) => updateLayer(activeLayer.id, { ny: Number(e.target.value) })} className="mt-2 w-full" />
                      </label>
                    </div>
                    {activeLayer.text !== undefined ? (
                      <div className="mt-3 grid grid-cols-2 gap-3 rounded-xl border border-gray-200 bg-white p-3">
                        <label className="text-xs text-gray-500">
                          Font size
                          <input
                            type="number"
                            min="6"
                            max="96"
                            value={activeLayer.fontSize}
                            onChange={(event) => updateLayer(activeLayer.id, { fontSize: Number(event.target.value) || activeLayer.fontSize })}
                            className="mt-1 w-full rounded-lg border border-gray-200 px-2 py-1 text-sm"
                          />
                        </label>
                        <label className="text-xs text-gray-500">
                          Color
                          <input
                            type="color"
                            value={colorToHex(activeLayer.color)}
                            onChange={(event) => updateLayer(activeLayer.id, { color: hexToTextColor(event.target.value) })}
                            className="mt-1 h-9 w-full rounded-lg border border-gray-200 bg-white p-1"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => updateLayer(activeLayer.id, { fontWeight: activeLayer.fontWeight === "bold" ? "normal" : "bold" })}
                          className={cn(
                            "rounded-lg border px-3 py-2 text-xs font-semibold",
                            activeLayer.fontWeight === "bold" ? "border-slate-900 bg-slate-900 text-white" : "border-gray-200 bg-white text-gray-700"
                          )}
                        >
                          Bold
                        </button>
                        <button
                          type="button"
                          onClick={() => updateLayer(activeLayer.id, { fontStyle: activeLayer.fontStyle === "italic" ? "normal" : "italic" })}
                          className={cn(
                            "rounded-lg border px-3 py-2 text-xs font-semibold",
                            activeLayer.fontStyle === "italic" ? "border-slate-900 bg-slate-900 text-white" : "border-gray-200 bg-white text-gray-700"
                          )}
                        >
                          Italic
                        </button>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-200/70">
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

        </div>
      </div>
      {file ? (
        <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-gray-200 bg-white/95 px-3 py-2 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] xl:hidden">
          <div className="grid grid-cols-4 gap-2">
            {([
              { id: "replace", label: "Replace", icon: FileText },
              { id: "text", label: "Text", icon: Type },
              { id: "image", label: "Image", icon: ImageIcon },
              { id: "signature", label: "Sign", icon: PenTool },
            ] as const).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActivePanel(item.id);
                  scrollToSectionIfOutside(editPanelRef.current, "end");
                }}
                className={cn(
                  "rounded-2xl px-2 py-2 text-[11px] font-semibold",
                  activePanel === item.id ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"
                )}
              >
                <div className="flex flex-col items-center gap-1">
                  <item.icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </div>
              </button>
            ))}
          </div>
        </nav>
      ) : null}
      </>
      )}
    </main>
  );
}


