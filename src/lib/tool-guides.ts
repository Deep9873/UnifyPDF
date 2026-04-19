export type ToolGuide = {
  overview: string;
  details: string;
  reliability: string;
  steps: string[];
};

const GUIDE_MAP: Record<string, ToolGuide> = {
  merge: {
    overview:
      "Merge PDF combines multiple files into one final document while preserving page order and readability.",
    details:
      "Use drag and reorder before processing to control the final sequence. This is useful for contracts, reports, and appendices.",
    reliability:
      "For best output, upload source files that already have final page orientation and naming.",
    steps: [
      "Upload two or more PDF files.",
      "Reorder files in the exact output order.",
      "Run merge and wait for processing to finish.",
      "Download the combined PDF.",
    ],
  },
  split: {
    overview:
      "Split PDF creates smaller files from a large document by page ranges or equal chunks.",
    details:
      "Use this when different teams need only part of a document, such as invoices, annexures, or legal exhibits.",
    reliability:
      "Validate page ranges before processing so each output contains the required sections.",
    steps: [
      "Upload the PDF to split.",
      "Choose page ranges or split strategy.",
      "Generate split outputs.",
      "Download the resulting files.",
    ],
  },
  "remove-pages": {
    overview:
      "Remove Pages deletes unwanted pages and exports a cleaner version of the same PDF.",
    details:
      "Useful when removing blank pages, duplicate scans, or irrelevant sections before sharing.",
    reliability:
      "Use clear page ranges like 2,5-8 and verify the final page count after processing.",
    steps: [
      "Upload the PDF.",
      "Enter page numbers/ranges to remove.",
      "Run processing.",
      "Download the cleaned PDF.",
    ],
  },
  "extract-pages": {
    overview:
      "Extract Pages pulls selected pages into a new standalone PDF file.",
    details:
      "Use this to share only important pages from larger documents without editing the original.",
    reliability:
      "Enter page ranges carefully and confirm extracted order before sending final output.",
    steps: [
      "Upload your source PDF.",
      "Enter the pages you want to keep.",
      "Generate the extracted PDF.",
      "Download the new document.",
    ],
  },
  organize: {
    overview:
      "Organize Pages lets you reorder pages, remove pages, and prepare final document flow.",
    details:
      "Use it before exporting client-ready files to avoid manual rework in desktop tools.",
    reliability:
      "Keep source page previews checked during reordering to avoid sequence mistakes.",
    steps: [
      "Upload your PDF.",
      "Reorder or remove pages using the page list.",
      "Apply changes and process.",
      "Download organized output.",
    ],
  },
  "scan-to-pdf": {
    overview:
      "Scan to PDF converts one or more document photos/scans into a single PDF.",
    details:
      "Best for bills, handwritten notes, and physical forms captured from camera images.",
    reliability:
      "Use clear, well-lit images and keep similar orientation across all uploaded scans.",
    steps: [
      "Upload JPG/PNG scan images.",
      "Check page order in the upload queue.",
      "Generate the combined PDF.",
      "Download scan-based output.",
    ],
  },
  compress: {
    overview:
      "Compress PDF reduces file size using server-side optimization profiles and optional target size control.",
    details:
      "Recommended mode balances readability and size, while Extreme mode is for strict upload limits.",
    reliability:
      "For predictable results, use target size in KB or keep preset modes with high-quality source files.",
    steps: [
      "Upload the PDF file.",
      "Select Recommended or Extreme, or set a target size.",
      "Run compression.",
      "Download optimized output.",
    ],
  },
  "repair-pdf": {
    overview:
      "Repair PDF rebuilds document structure so files open more reliably across viewers.",
    details:
      "Use it when PDFs fail to open, render partially, or show inconsistent page behavior.",
    reliability:
      "If repair does not recover content, try source re-export before uploading again.",
    steps: [
      "Upload the problematic PDF.",
      "Run repair processing.",
      "Review the repaired file in preview.",
      "Download fixed output.",
    ],
  },
  ocr: {
    overview:
      "OCR PDF extracts searchable text from scanned/image-based documents.",
    details:
      "Useful for old scans, printed forms, and documents that are not selectable.",
    reliability:
      "Higher scan quality and straight page alignment improve OCR accuracy.",
    steps: [
      "Upload scan-based PDF.",
      "Run OCR extraction.",
      "Review text output quality.",
      "Download searchable result.",
    ],
  },
  "jpg-to-pdf": {
    overview:
      "JPG to PDF packages image files into a shareable PDF document.",
    details:
      "Use this for image-based reports, receipts, and mobile-captured pages.",
    reliability:
      "Use high-resolution images to avoid blurry text in final output.",
    steps: [
      "Upload JPG/PNG images.",
      "Arrange order if needed.",
      "Generate PDF.",
      "Download final document.",
    ],
  },
  "word-to-pdf": {
    overview:
      "Word to PDF converts DOCX files into stable PDF output for sharing and printing.",
    details:
      "Best when you need consistent layout regardless of recipient device or installed fonts.",
    reliability:
      "Use final DOCX version and verify fonts/spacing in preview before distribution.",
    steps: [
      "Upload DOCX file.",
      "Run conversion.",
      "Check PDF preview.",
      "Download converted file.",
    ],
  },
  "ppt-to-pdf": {
    overview:
      "PowerPoint to PDF converts slide decks to fixed-format PDF pages.",
    details:
      "Useful for sharing presentations where layout must remain unchanged.",
    reliability:
      "Finalize slide animations and transitions before export, since PDF is static.",
    steps: [
      "Upload PPT/PPTX file.",
      "Run conversion.",
      "Review resulting pages.",
      "Download final PDF.",
    ],
  },
  "excel-to-pdf": {
    overview:
      "Excel to PDF converts spreadsheets to printable and shareable PDF format.",
    details:
      "Ideal for financial statements, reports, and audit-ready tabular output.",
    reliability:
      "Set clean sheet layout in source file to avoid clipped columns in output.",
    steps: [
      "Upload XLS/XLSX file.",
      "Run conversion.",
      "Review table fit in PDF.",
      "Download output.",
    ],
  },
  "html-to-pdf": {
    overview:
      "HTML to PDF captures website URLs or raw HTML into downloadable PDF documents.",
    details:
      "Use code mode for exact template control and URL mode for quick webpage snapshots.",
    reliability:
      "Dynamic sites may require stable URLs and enough load time before capture.",
    steps: [
      "Choose URL mode or HTML code mode.",
      "Provide source content.",
      "Run conversion.",
      "Download generated PDF.",
    ],
  },
  "pdf-to-word": {
    overview:
      "PDF to Word converts PDF pages into editable DOCX documents.",
    details:
      "Useful for updating policy docs, proposals, and document drafts without full rewrite.",
    reliability:
      "Complex layouts can need minor post-conversion formatting adjustments.",
    steps: [
      "Upload your PDF.",
      "Run conversion.",
      "Open DOCX for review.",
      "Download editable file.",
    ],
  },
  "pdf-to-powerpoint": {
    overview:
      "PDF to PowerPoint converts PDF pages into editable presentation slides.",
    details:
      "Use it to repurpose report PDFs into slide-friendly format for meetings.",
    reliability:
      "Graphic-heavy pages convert best with clear source resolution.",
    steps: [
      "Upload PDF document.",
      "Run PPTX conversion.",
      "Review slide structure.",
      "Download PowerPoint output.",
    ],
  },
  "pdf-to-excel": {
    overview:
      "PDF to Excel extracts tabular content from PDFs to editable spreadsheet format.",
    details:
      "Best for invoice tables, statements, and structured data migration.",
    reliability:
      "Clean table borders and aligned rows improve extraction consistency.",
    steps: [
      "Upload source PDF.",
      "Run XLSX conversion.",
      "Review extracted table cells.",
      "Download spreadsheet output.",
    ],
  },
  "pdf-to-pdfa": {
    overview:
      "PDF to PDF/A converts documents into archival format for long-term retention.",
    details:
      "Use this for compliance, records management, and legal archiving workflows.",
    reliability:
      "Keep source fonts embedded for best archival portability.",
    steps: [
      "Upload PDF file.",
      "Run PDF/A conversion.",
      "Validate archive output.",
      "Download compliance file.",
    ],
  },
  "pdf-to-jpg": {
    overview:
      "PDF to JPG exports each PDF page as an image for quick sharing and embedding.",
    details:
      "Useful for social previews, thumbnails, and presentation assets.",
    reliability:
      "For text-heavy docs, verify image clarity at final display size.",
    steps: [
      "Upload PDF document.",
      "Run image conversion.",
      "Review generated images.",
      "Download JPG output.",
    ],
  },
  rotate: {
    overview:
      "Rotate PDF fixes page orientation for scans, forms, and mixed-page documents.",
    details:
      "Apply rotation only to affected pages or process full files for uniform alignment.",
    reliability:
      "Check both portrait and landscape pages before exporting final file.",
    steps: [
      "Upload the PDF.",
      "Choose rotation angle/pages.",
      "Apply rotation.",
      "Download corrected PDF.",
    ],
  },
  watermark: {
    overview:
      "Add Watermark overlays text branding across pages with style, opacity, and layout control.",
    details:
      "Use centered or tiled watermark modes for confidentiality and brand identity.",
    reliability:
      "Keep opacity moderate so core content remains readable after stamping.",
    steps: [
      "Upload PDF.",
      "Configure text, color, layout, and opacity.",
      "Preview watermark placement.",
      "Apply and download output.",
    ],
  },
  "page-numbers": {
    overview:
      "Add Page Numbers stamps running numbers at the selected position on each page.",
    details:
      "Useful for legal bundles, contracts, and review documents with references.",
    reliability:
      "Set start value and placement before processing to avoid re-export cycles.",
    steps: [
      "Upload the PDF.",
      "Pick numbering position and start number.",
      "Preview placement.",
      "Generate numbered PDF.",
    ],
  },
  crop: {
    overview:
      "Crop PDF lets you draw an area, move it, resize it, and export a hard-cropped result.",
    details:
      "Apply crop to current page or all pages based on your cleanup requirement.",
    reliability:
      "Use the handle controls for precise boundaries and verify the page preview before export.",
    steps: [
      "Upload PDF and draw a crop box on preview.",
      "Move or resize selection handles to final bounds.",
      "Choose current page or all pages mode.",
      "Run crop and download result.",
    ],
  },
  "edit-pdf": {
    overview:
      "Edit PDF now groups visible text into larger live-edit blocks so you can work directly on the preview instead of fighting tiny text fragments.",
    details:
      "Select a text block, edit it live on the page, and export an updated PDF with stronger font, color, alignment, and line-fit preservation. It is best for real-world corrections, label changes, headings, and short content updates where the page structure should stay close to the original.",
    reliability:
      "Review dense replacements before final download. The editor now preserves more of the original look, but very complex magazine-style layouts can still need a final manual check.",
    steps: [
      "Upload PDF and open the interactive page preview.",
      "Click an existing text block to edit it directly on the page or in the side panel.",
      "Check the live preview, restore or clear text if needed, and review any fit warnings.",
      "Export edited PDF.",
    ],
  },
  protect: {
    overview:
      "Protect PDF adds password security to restrict access to sensitive documents.",
    details:
      "Use strong passwords before sharing confidential financial, legal, or HR files.",
    reliability:
      "Store passwords securely. Locked files cannot be opened without valid credentials.",
    steps: [
      "Upload PDF file.",
      "Set password/security options.",
      "Apply protection.",
      "Download protected PDF.",
    ],
  },
  unlock: {
    overview:
      "Unlock PDF removes password restrictions when you have valid authorized access.",
    details:
      "Use for internal editing workflows after permission checks.",
    reliability:
      "Only unlock files you own or have legal authority to modify.",
    steps: [
      "Upload protected PDF.",
      "Provide valid password.",
      "Run unlock process.",
      "Download unrestricted file.",
    ],
  },
  metadata: {
    overview:
      "Edit Metadata updates title, author, subject, and keyword fields in the PDF.",
    details:
      "Useful for document governance, search indexing, and compliance naming standards.",
    reliability:
      "Use consistent metadata conventions across teams for easier retrieval.",
    steps: [
      "Upload your PDF.",
      "Edit metadata fields.",
      "Apply metadata changes.",
      "Download updated PDF.",
    ],
  },
  esign: {
    overview:
      "eSign PDF supports draw, type, or upload signature workflows with live preview placement.",
    details:
      "Drag signature directly in preview to set final location before export.",
    reliability:
      "Use a clean signature image and verify page number before applying.",
    steps: [
      "Upload PDF and choose sign mode.",
      "Create or upload signature.",
      "Drag signature to final position.",
      "Apply and download signed PDF.",
    ],
  },
  "view-metadata": {
    overview:
      "View Metadata inspects PDF technical and document properties without modifying content.",
    details:
      "Use for debugging conversion issues and validating document provenance fields.",
    reliability:
      "Cross-check metadata with expected authoring and creation pipeline values.",
    steps: [
      "Upload the PDF.",
      "Read extracted metadata fields.",
      "Validate required properties.",
      "Proceed with edit/export if needed.",
    ],
  },
  "redact-pdf": {
    overview:
      "Redact PDF lets you draw redaction regions directly on page preview for sensitive content.",
    details:
      "Selected regions are flattened on export for stronger removal of visible data.",
    reliability:
      "Verify every sensitive zone, including headers/footers and repeated page sections.",
    steps: [
      "Upload PDF and draw redaction boxes.",
      "Adjust regions or remove incorrect ones.",
      "Export flattened redacted document.",
      "Review final output before sharing.",
    ],
  },
  "compare-pdf": {
    overview:
      "Compare PDF generates a structured difference report between two PDF documents.",
    details:
      "Use it for revision checks, content audits, and change verification workflows.",
    reliability:
      "For legal-grade review, pair automated report with manual visual validation.",
    steps: [
      "Upload two PDFs.",
      "Run comparison analysis.",
      "Review similarity and structure report.",
      "Download the comparison report file.",
    ],
  },
  "pdf-to-dxf": {
    overview:
      "PDF to DXF converts vector PDFs to CAD-ready DXF with unit and scale controls.",
    details:
      "Best for architectural and engineering drawings containing vector paths.",
    reliability:
      "Raster/scanned PDFs are not suitable for accurate CAD geometry extraction.",
    steps: [
      "Upload vector PDF drawing.",
      "Select output unit and scale.",
      "Run DXF conversion.",
      "Download CAD output.",
    ],
  },
  "pdf-to-hpgl": {
    overview:
      "PDF to HPGL converts vector drawings to PLT/HPGL format for plotter workflows.",
    details:
      "Use this in technical plotting pipelines where printer/plotter command output is required.",
    reliability:
      "Keep vectors clean in source PDF for stable line command generation.",
    steps: [
      "Upload vector PDF.",
      "Choose target unit and scale.",
      "Convert to HPGL/PLT.",
      "Download plotter file.",
    ],
  },
  "pdf-to-gcode": {
    overview:
      "PDF to GCode converts vector geometry into CNC motion paths.",
    details:
      "Useful for workshop routing, engraving, and CAD-CAM handoff workflows.",
    reliability:
      "Always simulate generated GCode before machine execution.",
    steps: [
      "Upload vector PDF drawing.",
      "Set unit and scale.",
      "Generate GCode paths.",
      "Download and validate machine file.",
    ],
  },
  "youtube-downloader": {
    overview:
      "YouTube Downloader fetches supported YouTube videos with selectable quality up to Full HD where available.",
    details:
      "Use the quality selector for video output or switch to audio-only mode to export MP3/M4A.",
    reliability:
      "Availability of 1080p and above depends on source uploads and platform stream availability.",
    steps: [
      "Paste a valid YouTube video URL.",
      "Select video quality or audio-only mode.",
      "Run download processing.",
      "Save the downloaded file.",
    ],
  },
  "shorts-downloader": {
    overview:
      "Shorts Downloader handles YouTube Shorts links with multiple output quality options.",
    details:
      "You can export video in available resolutions or extract audio in MP3/M4A.",
    reliability:
      "Some Shorts publish only limited stream variants; in that case closest available quality is used.",
    steps: [
      "Paste a valid YouTube Shorts URL.",
      "Choose quality or audio extraction mode.",
      "Run processing.",
      "Download the output file.",
    ],
  },
  "reels-downloader": {
    overview:
      "Reels Downloader processes supported Instagram Reel URLs for video or audio output.",
    details:
      "Choose video quality target or switch to audio-only extraction based on your use case.",
    reliability:
      "Private, unavailable, or region-restricted reels may fail to download.",
    steps: [
      "Paste a valid Instagram Reel URL.",
      "Select video quality or audio-only output.",
      "Start processing.",
      "Download the final media file.",
    ],
  },
};

const DEFAULT_GUIDE: ToolGuide = {
  overview:
    "This tool is designed for production-style document processing with clean output.",
  details:
    "Upload source files, configure options carefully, and process once settings match your expected result.",
  reliability:
    "Review final output quality and metadata before sharing externally.",
  steps: [
    "Upload source file.",
    "Configure tool options.",
    "Run processing.",
    "Download final output.",
  ],
};

export function getToolGuide(toolKey: string): ToolGuide {
  return GUIDE_MAP[toolKey] || DEFAULT_GUIDE;
}
