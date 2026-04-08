import { APP_NAME } from "@/lib/constants";
import { getCanonicalToolHrefByLegacyPath } from "@/lib/tool-registry";

function normalizeSiteUrl(rawValue?: string) {
  const fallback =
    process.env.NODE_ENV === "production"
      ? "https://www.unifypdf.click"
      : "http://localhost:3000";
  try {
    const parsed = new URL(rawValue?.trim() || fallback);
    if (parsed.hostname === "unifypdf.click") {
      parsed.hostname = "www.unifypdf.click";
    }
    if (parsed.hostname === "www.unifypdf.click") {
      parsed.protocol = "https:";
    }
    return parsed.toString().replace(/\/+$/, "");
  } catch {
    return fallback;
  }
}

export const SITE_URL = normalizeSiteUrl(process.env.NEXT_PUBLIC_APP_URL);

export type ToolSeoEntry = {
  slug: string;
  keyword: string;
  keywords: string[];
  name: string;
  shortAction: string;
  route: string;
  title: string;
  description: string;
  faq: Array<{ question: string; answer: string }>;
  howTo: string[];
};

type Seed = {
  slug: string;
  keyword: string;
  name: string;
  shortAction: string;
  route: string;
  actionVerb?: string;
};

function normalizeAction(action: string) {
  return action.replace(/\s+/g, " ").trim().toLowerCase();
}

function buildTitle(keyword: string, actionVerb?: string) {
  const action = actionVerb?.trim();
  if (action) {
    return `${keyword} Online Free | ${action} | UnifyPDF`;
  }
  return `${keyword} Online Free | UnifyPDF`;
}

function buildDescription(keyword: string, shortAction: string) {
  return `${keyword} online free to ${normalizeAction(shortAction)} with fast processing, cleaner output, and a workflow that is easier to repeat across teams.`;
}

function buildKeywords(keyword: string, shortAction: string, name: string) {
  const normalizedKeyword = keyword.toLowerCase();
  const normalizedName = name.toLowerCase();
  const action = normalizeAction(shortAction);

  const generated = [
    keyword,
    `${keyword} online`,
    `${keyword} online free`,
    `${keyword} free`,
    `${keyword} secure`,
    `${keyword} without watermark`,
    `${keyword} tool`,
    `best ${normalizedKeyword} tool`,
    `${normalizedKeyword} alternative`,
    `${normalizedName} online`,
    `${normalizedName} converter`,
    `${normalizedName} workflow`,
    `${keyword} to ${action}`,
    `fast ${normalizedKeyword}`,
    `professional ${normalizedKeyword}`,
    "ilovepdf alternative",
    "smallpdf alternative",
    "adobe acrobat online alternative",
    "pdf24 tools alternative",
    "dochub alternative",
    "online pdf tools",
    "free pdf tools",
    "secure pdf tools",
    "unifypdf",
  ];

  return Array.from(new Set(generated));
}

function buildFaq(keyword: string, shortAction: string) {
  const k = keyword.toLowerCase();
  const action = normalizeAction(shortAction);
  return [
    {
      question: `How do I ${k} online?`,
      answer: `Upload your file, choose options, and run processing to ${action}.`,
    },
    {
      question: `Is ${k} free on UnifyPDF?`,
      answer: `Yes. Core workflows are available on the free plan with daily usage limits.`,
    },
    {
      question: `Is ${k} secure?`,
      answer: `Yes. Files are transferred over encrypted channels and auto-cleaned after processing.`,
    },
    {
      question: `Will output quality stay reliable?`,
      answer: `UnifyPDF is tuned for practical quality and predictable output across business workflows.`,
    },
    {
      question: `Why choose UnifyPDF over iLovePDF or Smallpdf?`,
      answer: `UnifyPDF focuses on speed, privacy defaults, clean output, and transparent controls.`,
    },
  ];
}

function buildHowTo(name: string, shortAction: string) {
  return [
    `Open ${name} tool`,
    "Upload your file",
    `Configure options to ${normalizeAction(shortAction)}`,
    "Start processing",
    "Download final output",
  ];
}

function makeEntry(seed: Seed): ToolSeoEntry {
  const canonicalRoute = getCanonicalToolHrefByLegacyPath(seed.route) || `/${seed.slug}`;
  return {
    slug: seed.slug,
    keyword: seed.keyword,
    keywords: buildKeywords(seed.keyword, seed.shortAction, seed.name),
    name: seed.name,
    shortAction: seed.shortAction,
    route: canonicalRoute,
    title: buildTitle(seed.keyword, seed.actionVerb),
    description: buildDescription(seed.keyword, seed.shortAction),
    faq: buildFaq(seed.keyword, seed.shortAction),
    howTo: buildHowTo(seed.name, seed.shortAction),
  };
}

const TOOL_SEEDS: Seed[] = [
  { slug: "merge-pdf", keyword: "Merge PDF", name: "Merge PDF", shortAction: "combine files instantly", route: "/tools/merge", actionVerb: "Combine Files Fast" },
  { slug: "split-pdf", keyword: "Split PDF", name: "Split PDF", shortAction: "extract pages quickly", route: "/tools/split", actionVerb: "Extract Pages Fast" },
  { slug: "remove-pages-pdf", keyword: "Remove Pages PDF", name: "Remove Pages", shortAction: "delete unwanted pages", route: "/tools/remove-pages", actionVerb: "Delete Pages Fast" },
  { slug: "extract-pages-pdf", keyword: "Extract Pages PDF", name: "Extract Pages", shortAction: "pull exact page ranges", route: "/tools/extract-pages", actionVerb: "Export Selected Pages" },
  { slug: "organize-pdf", keyword: "Organize PDF", name: "Organize PDF", shortAction: "reorder and manage pages", route: "/tools/organize", actionVerb: "Reorder Pages Easily" },
  { slug: "scan-to-pdf", keyword: "Scan to PDF", name: "Scan to PDF", shortAction: "convert images to one PDF", route: "/tools/scan-to-pdf", actionVerb: "Build PDF from Scans" },
  { slug: "compress-pdf", keyword: "Compress PDF", name: "Compress PDF", shortAction: "reduce file size", route: "/tools/compress", actionVerb: "Reduce File Size" },
  { slug: "repair-pdf", keyword: "Repair PDF", name: "Repair PDF", shortAction: "fix damaged PDF structure", route: "/tools/repair-pdf", actionVerb: "Fix Corrupt Files" },
  { slug: "ocr-pdf", keyword: "OCR PDF", name: "OCR PDF", shortAction: "extract searchable text", route: "/tools/ocr", actionVerb: "Extract Text Fast" },
  { slug: "jpg-to-pdf", keyword: "JPG to PDF", name: "JPG to PDF", shortAction: "convert images to PDF", route: "/tools/jpg-to-pdf", actionVerb: "Convert Images Fast" },
  { slug: "word-to-pdf", keyword: "Word to PDF", name: "Word to PDF", shortAction: "convert DOCX to PDF", route: "/tools/word-to-pdf", actionVerb: "Convert DOCX Fast" },
  { slug: "powerpoint-to-pdf", keyword: "PowerPoint to PDF", name: "PowerPoint to PDF", shortAction: "convert PPTX to PDF", route: "/tools/ppt-to-pdf", actionVerb: "Convert Slides Fast" },
  { slug: "excel-to-pdf", keyword: "Excel to PDF", name: "Excel to PDF", shortAction: "convert XLSX to PDF", route: "/tools/excel-to-pdf", actionVerb: "Convert Sheets Fast" },
  { slug: "html-to-pdf", keyword: "HTML to PDF", name: "HTML to PDF", shortAction: "capture webpages to PDF", route: "/tools/html-to-pdf", actionVerb: "Capture Website Fast" },
  { slug: "pdf-to-jpg", keyword: "PDF to JPG", name: "PDF to JPG", shortAction: "convert pages to images", route: "/tools/pdf-to-jpg", actionVerb: "Convert Pages Fast" },
  { slug: "pdf-to-word", keyword: "PDF to Word", name: "PDF to Word", shortAction: "convert to editable DOCX", route: "/tools/pdf-to-word", actionVerb: "Convert to Editable DOCX" },
  { slug: "pdf-to-powerpoint", keyword: "PDF to PowerPoint", name: "PDF to PowerPoint", shortAction: "convert PDF to PPTX", route: "/tools/pdf-to-powerpoint", actionVerb: "Convert to Editable Slides" },
  { slug: "pdf-to-excel", keyword: "PDF to Excel", name: "PDF to Excel", shortAction: "extract tables to XLSX", route: "/tools/pdf-to-excel", actionVerb: "Extract Tables Fast" },
  { slug: "pdf-to-pdfa", keyword: "PDF to PDF/A", name: "PDF to PDF/A", shortAction: "archive for compliance", route: "/tools/pdf-to-pdfa", actionVerb: "Archive for Compliance" },
  { slug: "rotate-pdf", keyword: "Rotate PDF", name: "Rotate PDF", shortAction: "fix page orientation", route: "/tools/rotate", actionVerb: "Fix Orientation Fast" },
  { slug: "add-page-numbers", keyword: "Add Page Numbers PDF", name: "Add Page Numbers", shortAction: "insert page numbering", route: "/tools/page-numbers", actionVerb: "Insert Numbering Fast" },
  { slug: "add-watermark", keyword: "Add Watermark to PDF", name: "Add Watermark", shortAction: "brand and protect files", route: "/tools/watermark", actionVerb: "Brand Documents Fast" },
  { slug: "crop-pdf", keyword: "Crop PDF", name: "Crop PDF", shortAction: "trim page areas", route: "/tools/crop", actionVerb: "Trim Pages Precisely" },
  { slug: "edit-pdf", keyword: "Edit PDF", name: "Edit PDF", shortAction: "replace short visible text blocks", route: "/tools/edit-pdf", actionVerb: "Replace Visible Text Blocks" },
  { slug: "unlock-pdf", keyword: "Unlock PDF", name: "Unlock PDF", shortAction: "remove known restrictions", route: "/tools/unlock", actionVerb: "Remove Restrictions Fast" },
  { slug: "protect-pdf", keyword: "Protect PDF", name: "Protect PDF", shortAction: "add password security", route: "/tools/protect", actionVerb: "Add Password Security" },
  { slug: "esign-pdf", keyword: "Sign PDF", name: "Sign PDF", shortAction: "add digital signatures", route: "/tools/esign", actionVerb: "Sign Documents Fast" },
  { slug: "redact-pdf", keyword: "Redact PDF", name: "Redact PDF", shortAction: "black out sensitive areas", route: "/tools/redact-pdf", actionVerb: "Permanently Hide Content" },
  { slug: "compare-pdf", keyword: "Compare PDF", name: "Compare PDF", shortAction: "analyze differences quickly", route: "/tools/compare-pdf", actionVerb: "Find Differences Fast" },
  { slug: "pdf-to-dxf", keyword: "PDF to DXF", name: "PDF to DXF", shortAction: "convert to AutoCAD DXF", route: "/tools/pdf-to-dxf", actionVerb: "Export CAD DXF Fast" },
  { slug: "pdf-to-hpgl", keyword: "PDF to HPGL", name: "PDF to HPGL", shortAction: "convert to PLT plotter files", route: "/tools/pdf-to-hpgl", actionVerb: "Export Plotter Files Fast" },
  { slug: "pdf-to-gcode", keyword: "PDF to GCode", name: "PDF to GCode", shortAction: "convert vectors to CNC toolpaths", route: "/tools/pdf-to-gcode", actionVerb: "Generate CNC Paths Fast" },
  { slug: "youtube-video-downloader", keyword: "YouTube Video Downloader", name: "YouTube Downloader", shortAction: "download videos in full hd", route: "/tools/youtube-downloader", actionVerb: "Download YouTube Videos Fast" },
  { slug: "youtube-shorts-downloader", keyword: "YouTube Shorts Downloader", name: "Shorts Downloader", shortAction: "download shorts in hd quality", route: "/tools/shorts-downloader", actionVerb: "Download Shorts Fast" },
  { slug: "instagram-reels-downloader", keyword: "Instagram Reels Downloader", name: "Reels Downloader", shortAction: "download reels and extract audio", route: "/tools/reels-downloader", actionVerb: "Download Reels Fast" },
  { slug: "instagram-post-downloader", keyword: "Instagram Post Downloader", name: "Instagram Post Downloader", shortAction: "download instagram posts in original quality", route: "/tools/instagram-post-downloader", actionVerb: "Download Instagram Posts Fast" },
];

export const TOOL_SEO_ENTRIES: ToolSeoEntry[] = TOOL_SEEDS.map(makeEntry);

export const TOOL_SEO_MAP = new Map(TOOL_SEO_ENTRIES.map((entry) => [entry.slug, entry]));

export const APP_SOFTWARE_INFO = {
  name: APP_NAME,
  operatingSystem: "Web",
  applicationCategory: "BusinessApplication",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};
