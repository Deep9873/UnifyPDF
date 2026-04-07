import { NextResponse } from "next/server";
import { BLOG_ENTRIES } from "@/lib/seo/blog";
import { SITE_URL, TOOL_SEO_ENTRIES } from "@/lib/seo/config";
import { getEnabledPublicToolIds } from "@/lib/public-tool-catalog";

export const revalidate = 3600;

const STATIC_PATHS = [
  "/",
  "/tools",
  "/blog",
  "/pricing",
  "/about",
  "/privacy",
  "/terms",
  "/cookie-policy",
  "/careers",
  "/contact",
  "/status",
  "/help-center",
  "/best-alternative-to-ilovepdf",
  "/smallpdf-vs-unifypdf",
  "/adobe-acrobat-vs-unifypdf",
  "/how-to-merge-pdf-online-free",
  "/compress-pdf-without-losing-quality",
  "/for-students",
  "/for-businesses",
  "/for-hr-teams",
  "/for-legal-professionals",
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toUrlEntry(url: string, lastModified: string, priority: string): string {
  return [
    "<url>",
    `<loc>${escapeXml(url)}</loc>`,
    `<lastmod>${lastModified}</lastmod>`,
    "<changefreq>weekly</changefreq>",
    `<priority>${priority}</priority>`,
    "</url>",
  ].join("");
}

export async function GET() {
  const lastModified = new Date().toISOString();
  const enabledToolIds = new Set(await getEnabledPublicToolIds());

  const toolEntries = TOOL_SEO_ENTRIES.filter((tool) => {
    const toolRouteId = tool.route.split("/").filter(Boolean).at(-1);
    return toolRouteId ? enabledToolIds.has(toolRouteId) : true;
  });

  const urls = Array.from(
    new Map(
      [
        ...STATIC_PATHS.map((pathname) => ({
          url: `${SITE_URL}${pathname}`,
          priority: pathname === "/" ? "1.0" : "0.8",
        })),
        ...toolEntries.map((tool) => ({
          url: `${SITE_URL}/${tool.slug}`,
          priority: "0.9",
        })),
        ...BLOG_ENTRIES.map((post) => ({
          url: `${SITE_URL}/blog/${post.slug}`,
          priority: "0.75",
        })),
      ].map((entry) => [entry.url, entry])
    ).values()
  ).sort((a, b) => a.url.localeCompare(b.url));

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((entry) => toUrlEntry(entry.url, lastModified, entry.priority)),
    "</urlset>",
  ].join("");

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
