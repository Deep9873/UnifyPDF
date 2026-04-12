import { NextResponse } from "next/server";
import { BLOG_ENTRIES } from "@/lib/seo/blog";
import { SITE_URL } from "@/lib/seo/config";
import { getEnabledPublicToolIds } from "@/lib/public-tool-catalog";
import { CANONICAL_TOOL_ROUTES } from "@/lib/tool-registry";
import { CONTENT_LANDING_PAGES } from "@/lib/seo/content-pages";

export const revalidate = 3600;

const STATIC_PATHS = [
  "/",
  "/tools",
  "/blog",
  "/pricing",
  "/about",
  "/adobe-acrobat-vs-unifypdf",
  "/best-alternative-to-ilovepdf",
  "/best-free-pdf-tools-in-2026",
  "/ilovepdf-vs-smallpdf-vs-unifypdf",
  "/is-it-safe-to-use-online-pdf-tools",
  "/smallpdf-vs-unifypdf",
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
    "  <url>",
    `    <loc>${escapeXml(url)}</loc>`,
    `    <lastmod>${lastModified}</lastmod>`,
    "    <changefreq>weekly</changefreq>",
    `    <priority>${priority}</priority>`,
    "  </url>",
  ].join("\n");
}

export async function GET() {
  const lastModified = "2026-04-08T00:00:00.000Z";

  const enabledToolIds = new Set(await getEnabledPublicToolIds());
  const toolEntries = CANONICAL_TOOL_ROUTES.filter((tool) => enabledToolIds.has(tool.toolId));

  const urls = Array.from(
    new Map(
      [
        ...STATIC_PATHS.map((pathname) => ({
          url: `${SITE_URL}${pathname}`,
          priority: pathname === "/" ? "1.0" : "0.8",
        })),
        ...toolEntries.map((tool) => ({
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
      ].map((entry) => [entry.url, entry])
    ).values()
  ).sort((a, b) => a.url.localeCompare(b.url));

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((entry) => toUrlEntry(entry.url, lastModified, entry.priority)),
    "</urlset>",
  ].join("\n");

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
