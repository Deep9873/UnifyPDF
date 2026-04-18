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
  const allEntries = [
    ...STATIC_PATHS.map(({ path, priority }) => ({
      url: `${SITE_URL}${path}`,
      priority,
    })),
    ...CANONICAL_TOOL_ROUTES.filter(
      (tool) => !EXCLUDED_TOOL_IDS.has(tool.toolId)
    ).map((tool) => ({
      url: `${SITE_URL}/${tool.canonicalSlug}`,
      priority: "0.9",
    })),
    ...CONTENT_LANDING_PAGES.map((page) => ({
      url: `${SITE_URL}/${page.slug}`,
      priority: "0.8",
    })),
    ...BLOG_ENTRIES.map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}`,
      priority: "0.75",
    })),
  ];

  // Deduplicate by URL, first occurrence wins
  const seen = new Set<string>();
  const entries = allEntries
    .filter(({ url }) => {
      if (seen.has(url)) return false;
      seen.add(url);
      return true;
    })
    .map(({ url, priority }) => urlEntry(url, priority));

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "text/xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
    },
  });
}
