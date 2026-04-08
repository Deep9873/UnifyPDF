const LOCAL_PROCESSING_TOOL_IDS = new Set([
  "merge",
  "split",
  "remove-pages",
  "extract-pages",
  "organize",
  "scan-to-pdf",
  "jpg-to-pdf",
  "pdf-to-jpg",
  "rotate",
  "watermark",
  "page-numbers",
  "protect",
  "unlock",
  "metadata",
  "esign",
  "view-metadata",
  "crop",
  "edit-pdf",
  "redact-pdf",
  "compare-pdf",
]);

export function isLocalProcessingTool(toolId?: string | null) {
  return toolId ? LOCAL_PROCESSING_TOOL_IDS.has(toolId) : false;
}

export function getLocalProcessingCopy(toolId?: string | null) {
  if (!isLocalProcessingTool(toolId)) return null;

  return {
    badge: "Private in browser",
    title: "This workflow stays on your device after the page loads",
    body: "This tool runs in your browser, so your file does not need to be uploaded to our processing server for the core action. Once the page is loaded, many of these workflows can keep working even if your internet drops.",
    note: "That makes it a stronger choice for privacy-sensitive everyday edits, page organization, signatures, and quick offline-safe document tasks.",
  };
}
