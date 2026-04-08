export type CanonicalToolRoute = {
  toolId: string;
  canonicalSlug: string;
  legacyPath: string;
  aliases?: string[];
};

export const CANONICAL_TOOL_ROUTES: CanonicalToolRoute[] = [
  { toolId: "merge", canonicalSlug: "merge-pdf", legacyPath: "/tools/merge" },
  { toolId: "split", canonicalSlug: "split-pdf", legacyPath: "/tools/split" },
  { toolId: "remove-pages", canonicalSlug: "remove-pages-pdf", legacyPath: "/tools/remove-pages" },
  { toolId: "extract-pages", canonicalSlug: "extract-pages-pdf", legacyPath: "/tools/extract-pages" },
  { toolId: "organize", canonicalSlug: "organize-pdf", legacyPath: "/tools/organize" },
  { toolId: "scan-to-pdf", canonicalSlug: "scan-to-pdf", legacyPath: "/tools/scan-to-pdf" },
  { toolId: "compress", canonicalSlug: "compress-pdf", legacyPath: "/tools/compress" },
  { toolId: "repair-pdf", canonicalSlug: "repair-pdf", legacyPath: "/tools/repair-pdf" },
  { toolId: "ocr", canonicalSlug: "ocr-pdf", legacyPath: "/tools/ocr" },
  { toolId: "jpg-to-pdf", canonicalSlug: "jpg-to-pdf", legacyPath: "/tools/jpg-to-pdf" },
  { toolId: "word-to-pdf", canonicalSlug: "word-to-pdf", legacyPath: "/tools/word-to-pdf", aliases: ["word-to-pdf-online-for-resume-or-report"] },
  { toolId: "ppt-to-pdf", canonicalSlug: "powerpoint-to-pdf", legacyPath: "/tools/ppt-to-pdf", aliases: ["ppt-to-pdf"] },
  { toolId: "excel-to-pdf", canonicalSlug: "excel-to-pdf", legacyPath: "/tools/excel-to-pdf" },
  { toolId: "html-to-pdf", canonicalSlug: "html-to-pdf", legacyPath: "/tools/html-to-pdf" },
  { toolId: "pdf-to-word", canonicalSlug: "pdf-to-word", legacyPath: "/tools/pdf-to-word" },
  { toolId: "pdf-to-powerpoint", canonicalSlug: "pdf-to-powerpoint", legacyPath: "/tools/pdf-to-powerpoint" },
  { toolId: "pdf-to-excel", canonicalSlug: "pdf-to-excel", legacyPath: "/tools/pdf-to-excel" },
  { toolId: "pdf-to-pdfa", canonicalSlug: "pdf-to-pdfa", legacyPath: "/tools/pdf-to-pdfa" },
  { toolId: "pdf-to-dxf", canonicalSlug: "pdf-to-dxf", legacyPath: "/tools/pdf-to-dxf" },
  { toolId: "pdf-to-hpgl", canonicalSlug: "pdf-to-hpgl", legacyPath: "/tools/pdf-to-hpgl" },
  { toolId: "pdf-to-gcode", canonicalSlug: "pdf-to-gcode", legacyPath: "/tools/pdf-to-gcode" },
  { toolId: "youtube-downloader", canonicalSlug: "youtube-video-downloader", legacyPath: "/tools/youtube-downloader" },
  { toolId: "shorts-downloader", canonicalSlug: "youtube-shorts-downloader", legacyPath: "/tools/shorts-downloader" },
  { toolId: "reels-downloader", canonicalSlug: "instagram-reels-downloader", legacyPath: "/tools/reels-downloader" },
  { toolId: "instagram-post-downloader", canonicalSlug: "instagram-post-downloader", legacyPath: "/tools/instagram-post-downloader" },
  { toolId: "pdf-to-jpg", canonicalSlug: "pdf-to-jpg", legacyPath: "/tools/pdf-to-jpg" },
  { toolId: "rotate", canonicalSlug: "rotate-pdf", legacyPath: "/tools/rotate" },
  { toolId: "watermark", canonicalSlug: "add-watermark", legacyPath: "/tools/watermark" },
  { toolId: "page-numbers", canonicalSlug: "add-page-numbers", legacyPath: "/tools/page-numbers" },
  { toolId: "protect", canonicalSlug: "protect-pdf", legacyPath: "/tools/protect" },
  { toolId: "unlock", canonicalSlug: "unlock-pdf", legacyPath: "/tools/unlock" },
  { toolId: "metadata", canonicalSlug: "edit-pdf-metadata", legacyPath: "/tools/metadata" },
  { toolId: "esign", canonicalSlug: "esign-pdf", legacyPath: "/tools/esign", aliases: ["sign-pdf"] },
  { toolId: "view-metadata", canonicalSlug: "view-pdf-metadata", legacyPath: "/tools/view-metadata" },
  { toolId: "crop", canonicalSlug: "crop-pdf", legacyPath: "/tools/crop" },
  { toolId: "edit-pdf", canonicalSlug: "edit-pdf", legacyPath: "/tools/edit-pdf" },
  { toolId: "redact-pdf", canonicalSlug: "redact-pdf", legacyPath: "/tools/redact-pdf" },
  { toolId: "compare-pdf", canonicalSlug: "compare-pdf", legacyPath: "/tools/compare-pdf" },
];

const routeByToolId = new Map(CANONICAL_TOOL_ROUTES.map((route) => [route.toolId, route]));
const routeByCanonicalSlug = new Map(CANONICAL_TOOL_ROUTES.map((route) => [route.canonicalSlug, route]));
const routeByLegacyPath = new Map(CANONICAL_TOOL_ROUTES.map((route) => [route.legacyPath, route]));
const routeByAlias = new Map(
  CANONICAL_TOOL_ROUTES.flatMap((route) => (route.aliases || []).map((alias) => [alias, route] as const))
);

export function getCanonicalToolRouteByToolId(toolId: string) {
  return routeByToolId.get(toolId) || null;
}

export function getCanonicalToolRouteBySlug(slug: string) {
  return routeByCanonicalSlug.get(slug) || routeByAlias.get(slug) || null;
}

export function getCanonicalToolRouteByLegacyPath(pathname: string) {
  return routeByLegacyPath.get(pathname) || null;
}

export function getCanonicalToolHref(toolId: string) {
  return routeByToolId.get(toolId)
    ? `/${routeByToolId.get(toolId)!.canonicalSlug}`
    : "/tools";
}

export function getCanonicalToolHrefByLegacyPath(pathname: string) {
  const route = getCanonicalToolRouteByLegacyPath(pathname);
  return route ? `/${route.canonicalSlug}` : null;
}

export function resolveToolIdFromPathname(pathname: string) {
  const cleanPath = pathname.split("?")[0].replace(/\/+$/, "") || "/";
  const fromLegacy = getCanonicalToolRouteByLegacyPath(cleanPath);
  if (fromLegacy) return fromLegacy.toolId;

  const slug = cleanPath.replace(/^\//, "");
  const fromSlug = getCanonicalToolRouteBySlug(slug);
  return fromSlug?.toolId || null;
}
