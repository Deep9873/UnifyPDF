import { BLOG_ENTRIES } from "@/lib/seo/blog";
import { SITE_URL } from "@/lib/seo/config";
import { CANONICAL_TOOL_ROUTES } from "@/lib/tool-registry";
import { CONTENT_LANDING_PAGES } from "@/lib/seo/content-pages";

export const dynamic = "force-static";
export const revalidate = 86400;

const STATIC_PATHS = [
  { path: "/", priority: "1.0" },
  { path: "/tools", priority: "0.8" },
  { path: "/blog", priority: "0.8" },
  { path: "/pricing", priority: "0.8" },
  { path: "/about", priority: "0.8" },
  { path: "/adobe-acrobat-vs-unifypdf", priority: "0.8" },
  { path: "/best-alternative-to-ilovepdf", priority: "0.8" },
  { path: "/best-free-pdf-tools-in-2026", priority: "0.8" },
  { path: "/ilovepdf-vs-smallpdf-vs-unifypdf", priority: "0.8" },
  { path: "/is-it-safe-to-use-online-pdf-tools", priority: "0.8" },
  { path: "/smallpdf-vs-unifypdf", priority: "0.8" },
  { path: "/for-students", priority: "0.8" },
  { path: "/for-businesses", priority: "0.8" },
  { path: "/for-hr-teams", priority: "0.8" },
  { path: "/for-legal-professionals", priority: "0.8" },
];

const EXCLUDED_TOOL_IDS = new Set([
  "youtube-downloader",
  "shorts-downloader",
  "reels-downloader",
  "instagram-post-downloader",
]);

const lastModified = "2026-04-08T00:00:00.000Z";

function urlEntry(loc: string, priority: string): string {
  return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastModified}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
}

export async function GET() {
  const entries: string[] = [
    ...STATIC_PATHS.map(({ path, priority }) =>
      urlEntry(`${SITE_URL}${path}`, priority)
    ),
    ...CANONICAL_TOOL_ROUTES.filter(
      (tool) => !EXCLUDED_TOOL_IDS.has(tool.toolId)
    ).map((tool) => urlEntry(`${SITE_URL}/${tool.canonicalSlug}`, "0.9")),
    ...CONTENT_LANDING_PAGES.map((page) =>
      urlEntry(`${SITE_URL}/${page.slug}`, "0.8")
    ),
    ...BLOG_ENTRIES.map((post) =>
      urlEntry(`${SITE_URL}/blog/${post.slug}`, "0.75")
    ),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
    },
  });
}
