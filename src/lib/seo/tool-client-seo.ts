type ToolSeoConfig = {
  title: string;
  description: string;
  keywords: string[];
};

const BASE_KEYWORDS = [
  "pdf tools",
  "online pdf tools",
  "free pdf tools",
  "secure pdf tools",
  "no watermark pdf tools",
  "fast pdf processing",
  "unifypdf",
  "ilovepdf alternative",
  "smallpdf alternative",
  "adobe acrobat online alternative",
  "pdf24 alternative",
  "dochub alternative",
  "pdf converter online",
  "pdf editor online",
  "document workflow automation",
  "business pdf software",
  "student pdf tools",
  "legal pdf tools",
  "hr pdf tools",
];

function expandKeywords(primary: string, variants: string[]) {
  const generated = [
    primary,
    `${primary} online`,
    `${primary} free`,
    `${primary} fast`,
    `${primary} secure`,
    `${primary} without watermark`,
    `${primary} no signup`,
    `${primary} browser tool`,
    `${primary} web app`,
    `${primary} high quality`,
    `${primary} alternative`,
    `best ${primary.toLowerCase()} tool`,
    ...variants,
    ...BASE_KEYWORDS,
  ];
  return Array.from(new Set(generated)).slice(0, 70);
}

function makeToolSeo(
  primary: string,
  title: string,
  description: string,
  variants: string[]
): ToolSeoConfig {
  return {
    title,
    description,
    keywords: expandKeywords(primary, variants),
  };
}

export const TOOL_CLIENT_SEO: Record<string, ToolSeoConfig> = {
  merge: makeToolSeo(
    "merge pdf",
    "Merge PDF Online Free - Fast & Secure | UnifyPDF",
    "Merge PDF files quickly with secure processing, clean output, and no signup. Better alternative to iLovePDF, Smallpdf, Adobe Acrobat Online, PDF24, and DocHub.",
    ["combine pdf files", "join pdf pages", "pdf merger free", "batch merge pdf", "merge contract pdf"]
  ),
  split: makeToolSeo(
    "split pdf",
    "Split PDF Online Free - Fast & Secure | UnifyPDF",
    "Split PDF documents into exact ranges in seconds. Fast, private, and watermark-free workflow designed to outperform generic split tools.",
    ["extract pdf pages", "pdf page extractor", "split pdf by range", "split large pdf", "separate pdf pages"]
  ),
  "remove-pages": makeToolSeo(
    "remove pages from pdf",
    "Remove Pages from PDF Online Free | UnifyPDF",
    "Delete unwanted pages from PDF files instantly with secure processing and clean output. Ideal for legal, business, and student document cleanup.",
    ["delete pdf pages", "remove specific pages from pdf", "pdf page remover", "trim pdf pages", "cleanup pdf pages"]
  ),
  "extract-pages": makeToolSeo(
    "extract pages from pdf",
    "Extract Pages from PDF Online Free | UnifyPDF",
    "Extract exact pages or ranges from PDF files in seconds. Secure online workflow with accurate page selection and no watermark output.",
    ["pdf page extractor online", "extract pdf range", "save selected pdf pages", "split and extract pdf", "pdf page export"]
  ),
  organize: makeToolSeo(
    "organize pdf",
    "Organize PDF Pages Online Free | UnifyPDF",
    "Organize PDF pages by reordering, rotating, and removing pages with a fast online workflow built for practical document operations.",
    ["reorder pdf pages", "manage pdf pages", "arrange pdf pages online", "page order pdf tool", "pdf page manager"]
  ),
  "scan-to-pdf": makeToolSeo(
    "scan to pdf",
    "Scan to PDF Online Free - Build PDF from Images | UnifyPDF",
    "Convert scans and document photos into one clean PDF file online. Fast, secure, and practical for office and student workflows.",
    ["image scan to pdf", "camera scan to pdf", "photos to pdf", "create pdf from scans", "scan document converter"]
  ),
  compress: makeToolSeo(
    "compress pdf",
    "Compress PDF Online Free - Fast & Secure | UnifyPDF",
    "Compress PDF files with quality controls and target size options. Secure and fast compression workflow built for high-quality business usage.",
    ["reduce pdf size", "shrink pdf file", "compress pdf in kb", "target size pdf compression", "extreme pdf compression"]
  ),
  "repair-pdf": makeToolSeo(
    "repair pdf",
    "Repair PDF Online Free - Fix Corrupt Files | UnifyPDF",
    "Repair damaged PDF files online by rebuilding structure for better compatibility across viewers, printers, and enterprise workflows.",
    ["fix corrupt pdf", "recover damaged pdf", "pdf recovery tool", "open broken pdf", "repair unreadable pdf"]
  ),
  ocr: makeToolSeo(
    "ocr pdf",
    "OCR PDF Online Free - Extract Text Fast | UnifyPDF",
    "Run OCR on PDF files to extract searchable text from scans and image-based documents. Fast and secure online OCR workflow.",
    ["pdf text recognition", "scan to searchable pdf", "extract text from scanned pdf", "ocr scanned document", "pdf ocr converter"]
  ),
  "jpg-to-pdf": makeToolSeo(
    "jpg to pdf",
    "JPG to PDF Online Free - Fast & Secure | UnifyPDF",
    "Convert JPG images to PDF with fast processing, custom ordering, and clean output. Ideal for reports, forms, and scanned image bundles.",
    ["image to pdf converter", "png to pdf online", "combine jpg into pdf", "photo to pdf", "batch image to pdf"]
  ),
  "word-to-pdf": makeToolSeo(
    "word to pdf",
    "Word to PDF Online Free - DOCX Converter | UnifyPDF",
    "Convert Word documents to PDF online with reliable formatting and secure processing. Fast DOCX to PDF conversion for business workflows.",
    ["docx to pdf", "convert word file to pdf", "word document converter", "word pdf export", "online doc to pdf"]
  ),
  "ppt-to-pdf": makeToolSeo(
    "powerpoint to pdf",
    "PowerPoint to PDF Online Free - PPTX Converter | UnifyPDF",
    "Convert PowerPoint slides to PDF online with clean layout and secure processing. Fast PPTX to PDF conversion for presentations and reports.",
    ["ppt to pdf", "pptx converter", "slides to pdf online", "presentation to pdf", "export powerpoint pdf"]
  ),
  "excel-to-pdf": makeToolSeo(
    "excel to pdf",
    "Excel to PDF Online Free - XLSX Converter | UnifyPDF",
    "Convert Excel spreadsheets to PDF with practical formatting and secure processing. Fast XLSX to PDF workflow for reporting and archiving.",
    ["xlsx to pdf", "spreadsheet to pdf", "excel sheet converter", "table to pdf", "online excel pdf export"]
  ),
  "html-to-pdf": makeToolSeo(
    "html to pdf",
    "HTML to PDF Online Free - Website to PDF | UnifyPDF",
    "Convert HTML code or website URLs to PDF online with fast rendering and secure processing. Practical output for web snapshots and archives.",
    ["website to pdf", "webpage to pdf", "url to pdf converter", "html document to pdf", "web capture pdf"]
  ),
  "pdf-to-jpg": makeToolSeo(
    "pdf to jpg",
    "PDF to JPG Online Free - Convert Pages to Images | UnifyPDF",
    "Convert PDF pages to high-quality JPG images with fast processing and secure output. Great for previews, sharing, and slide assets.",
    ["pdf page to image", "convert pdf to jpeg", "pdf image export", "save pdf as jpg", "pdf to image converter"]
  ),
  "pdf-to-word": makeToolSeo(
    "pdf to word",
    "PDF to Word Online Free - Fast & Secure | UnifyPDF",
    "Convert PDF to editable Word documents online with secure and high-speed processing. Reliable conversion alternative to iLovePDF and Smallpdf.",
    ["convert pdf to docx", "editable word from pdf", "pdf docx converter", "scanned pdf to word", "accurate pdf to word"]
  ),
  "pdf-to-powerpoint": makeToolSeo(
    "pdf to powerpoint",
    "PDF to PowerPoint Online Free - PDF to PPTX | UnifyPDF",
    "Convert PDF files to editable PowerPoint slides online with secure processing and practical layout retention for business decks.",
    ["pdf to ppt", "pdf to pptx", "convert pdf to slides", "editable powerpoint from pdf", "presentation converter"]
  ),
  "pdf-to-excel": makeToolSeo(
    "pdf to excel",
    "PDF to Excel Online Free - PDF to XLSX | UnifyPDF",
    "Convert PDF tables to editable Excel sheets online with secure processing. Fast PDF to XLSX extraction for finance and reporting workflows.",
    ["pdf table to excel", "pdf to xlsx", "extract tables from pdf", "pdf spreadsheet converter", "data extraction pdf"]
  ),
  "pdf-to-pdfa": makeToolSeo(
    "pdf to pdfa",
    "PDF to PDF/A Online Free - Archive Converter | UnifyPDF",
    "Convert standard PDF documents to PDF/A archival format for long-term retention and compliance-friendly document management.",
    ["archive pdf", "pdfa converter", "pdf archival format", "convert pdf for compliance", "long term pdf storage"]
  ),
  rotate: makeToolSeo(
    "rotate pdf",
    "Rotate PDF Online Free - Fast & Secure | UnifyPDF",
    "Rotate PDF pages and fix orientation instantly with secure processing and clean output. Useful for scanned files, forms, and reports.",
    ["turn pdf pages", "fix upside down pdf", "rotate scanned pdf", "bulk rotate pdf", "page orientation tool"]
  ),
  "page-numbers": makeToolSeo(
    "add page numbers to pdf",
    "Add Page Numbers to PDF Online Free | UnifyPDF",
    "Add page numbers to PDF files with control over style and position. Fast online workflow for legal packets, reports, and manuals.",
    ["pdf pagination tool", "insert page numbers in pdf", "number pdf pages", "page numbering pdf", "pdf footer numbers"]
  ),
  watermark: makeToolSeo(
    "add watermark to pdf",
    "Add Watermark to PDF Online Free - Fast & Secure | UnifyPDF",
    "Add text or image watermark to PDF files with opacity, angle, and placement controls. Ideal for branding and content protection.",
    ["pdf watermark tool", "text watermark pdf", "logo watermark pdf", "stamp pdf online", "brand documents pdf"]
  ),
  crop: makeToolSeo(
    "crop pdf",
    "Crop PDF Online Free - Trim Pages Precisely | UnifyPDF",
    "Crop PDF pages to remove margins or focus content areas with precise controls and secure processing.",
    ["trim pdf pages", "cut pdf margins", "pdf page cropper", "resize visible area pdf", "crop scanned pdf"]
  ),
  "edit-pdf": makeToolSeo(
    "edit pdf",
    "Edit PDF Online Free - Basic Text Replacement | UnifyPDF",
    "Replace short visible PDF text blocks by selecting content directly on-page and exporting updated files. Best for practical text corrections, not full layout editing.",
    ["edit existing pdf text", "modify pdf text", "basic pdf text replacement", "update pdf content", "pdf editor without watermark"]
  ),
  protect: makeToolSeo(
    "protect pdf",
    "Protect PDF Online Free - Fast & Secure | UnifyPDF",
    "Protect PDF files with password encryption and secure sharing controls. Ideal for contracts, legal packets, and confidential documents.",
    ["password protect pdf", "encrypt pdf file", "pdf security lock", "secure pdf sharing", "lock pdf with password"]
  ),
  unlock: makeToolSeo(
    "unlock pdf",
    "Unlock PDF Online Free - Fast & Secure | UnifyPDF",
    "Unlock PDF files by removing known restrictions with secure online processing and clean output for authorized workflows.",
    ["remove pdf password", "decrypt pdf online", "unlock protected pdf", "pdf password remover", "remove restrictions pdf"]
  ),
  esign: makeToolSeo(
    "esign pdf",
    "eSign PDF Online Free - Sign Documents Fast | UnifyPDF",
    "Sign PDF documents online using draw, type, or upload signature methods. Fast and secure signing workflow for approvals and contracts.",
    ["sign pdf online", "digital signature pdf", "draw signature on pdf", "typed signature pdf", "online contract signing"]
  ),
  "redact-pdf": makeToolSeo(
    "redact pdf",
    "Redact PDF Online Free - Highlight and Blackout | UnifyPDF",
    "Redact PDF files by selecting exact page areas and applying permanent blackouts. Built for legal, HR, and compliance data protection.",
    ["blackout pdf text", "pdf redaction online", "hide sensitive data in pdf", "permanent redaction tool", "legal pdf redaction"]
  ),
  "compare-pdf": makeToolSeo(
    "compare pdf",
    "Compare PDF Online Free - Difference Report | UnifyPDF",
    "Compare two PDF files and generate a structured report for page and content differences with secure online processing.",
    ["pdf diff tool", "compare two pdf files", "pdf comparison report", "document difference checker", "pdf version comparison"]
  ),
  "pdf-to-dxf": makeToolSeo(
    "pdf to dxf",
    "PDF to DXF AutoCAD Converter Online Free | UnifyPDF",
    "Convert PDF to DXF and PDF to AutoCAD-compatible files online. Adjust output unit and scale for CAD-ready vector workflows.",
    ["convert pdf drawing to dxf", "pdf to autocad", "vector pdf to dxf", "engineering pdf conversion", "cad import from pdf"]
  ),
  "pdf-to-hpgl": makeToolSeo(
    "pdf to hpgl",
    "PDF to HPGL Online Free - PDF to PLT Converter | UnifyPDF",
    "Convert vector PDFs to HPGL/PLT plotter format with unit and scale controls. Practical for technical drawing and plotting pipelines.",
    ["pdf to plt", "hpgl converter", "plotter file conversion", "vector pdf to hpgl", "cad plot output"]
  ),
  "pdf-to-gcode": makeToolSeo(
    "pdf to gcode",
    "PDF to GCode Online Free - CNC Path Converter | UnifyPDF",
    "Convert vector PDF paths into CNC-ready GCode online with scale and unit controls. Designed for CAD/CAM and workshop workflows.",
    ["pdf to cnc", "vector to gcode", "pdf cnc converter", "gcode path generation", "cad to gcode workflow"]
  ),
  "youtube-downloader": makeToolSeo(
    "youtube video downloader",
    "YouTube Video Downloader Online - Full HD & Audio | UnifyPDF",
    "Download YouTube videos online with quality options including Full HD (1080p) and audio-only extraction in MP3/M4A.",
    ["youtube downloader full hd", "download youtube video 1080p", "youtube to mp3", "youtube audio extractor", "shorts downloader"]
  ),
  "shorts-downloader": makeToolSeo(
    "youtube shorts downloader",
    "YouTube Shorts Downloader Online - HD & Audio | UnifyPDF",
    "Download YouTube Shorts in available qualities including HD and extract audio-only output quickly and securely.",
    ["download shorts video", "youtube shorts to mp3", "shorts full hd downloader", "short video downloader", "youtube reels download"]
  ),
  "reels-downloader": makeToolSeo(
    "instagram reels downloader",
    "Instagram Reels Downloader Online - HD & Audio | UnifyPDF",
    "Download Instagram Reels in quality options and extract audio-only files in MP3 or M4A format.",
    ["reels video downloader", "instagram reel to mp3", "download reels full hd", "instagram audio extractor", "social media video downloader"]
  ),
  metadata: makeToolSeo(
    "edit pdf metadata",
    "Edit PDF Metadata Online Free | UnifyPDF",
    "Edit PDF title, author, subject, and keywords online with a quick and secure metadata workflow.",
    ["pdf metadata editor", "update pdf title author", "pdf document properties", "metadata pdf tool", "pdf info editor"]
  ),
  "view-metadata": makeToolSeo(
    "view pdf metadata",
    "View PDF Metadata Online Free | UnifyPDF",
    "Inspect PDF metadata, headers, and document properties online for audit, troubleshooting, and workflow validation.",
    ["pdf metadata viewer", "inspect pdf properties", "pdf header info", "pdf info checker", "document metadata analysis"]
  ),
};

export const DEFAULT_TOOL_SEO: ToolSeoConfig = {
  title: "PDF Tool Online Free - Fast & Secure | UnifyPDF",
  description:
    "Use UnifyPDF tools online with secure and fast processing. Merge, split, compress, convert, sign, protect, and edit PDF files with no watermark workflow.",
  keywords: expandKeywords("pdf tool", [
    "online document tools",
    "free document converter",
    "secure file processing",
    "browser-based pdf editor",
    "pdf workflow software",
    "pdf productivity suite",
    "pdf toolkit online",
    "best pdf utility",
    "pdf operations platform",
    "business document tools",
  ]),
};
