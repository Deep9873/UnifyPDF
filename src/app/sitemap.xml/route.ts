import { NextResponse } from "next/server";
import { SITE_URL, TOOL_SEO_ENTRIES } from "@/lib/seo/config";
import { BLOG_ENTRIES } from "@/lib/seo/blog";

export const runtime = "nodejs";
export const revalidate = 3600;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildEntries() {
  const now = new Date().toISOString();
  const staticPaths = [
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

  const entries = [
    ...staticPaths.map((pathname) => ({
      loc: `${SITE_URL}${pathname}`,
      lastmod: now,
      changefreq: "weekly",
      priority: pathname === "/" ? "1.0" : "0.8",
    })),
    ...TOOL_SEO_ENTRIES.map((tool) => ({
      loc: `${SITE_URL}/${tool.slug}`,
      lastmod: now,
      changefreq: "weekly",
      priority: "0.9",
    })),
    ...BLOG_ENTRIES.map((post) => ({
      loc: `${SITE_URL}/blog/${post.slug}`,
      lastmod: now,
      changefreq: "monthly",
      priority: "0.75",
    })),
  ];

  return Array.from(new Map(entries.map((entry) => [entry.loc, entry])).values()).sort((a, b) =>
    a.loc.localeCompare(b.loc)
  );
}

export async function GET() {
  const entries = buildEntries();
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries.map(
      (entry) =>
        [
          "  <url>",
          `    <loc>${escapeXml(entry.loc)}</loc>`,
          `    <lastmod>${entry.lastmod}</lastmod>`,
          `    <changefreq>${entry.changefreq}</changefreq>`,
          `    <priority>${entry.priority}</priority>`,
          "  </url>",
        ].join("\n")
    ),
    "</urlset>",
  ].join("\n");

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
