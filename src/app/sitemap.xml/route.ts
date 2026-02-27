import { NextResponse } from "next/server";
import { SITE_URL, TOOL_SEO_ENTRIES } from "@/lib/seo/config";
import { BLOG_ENTRIES } from "@/lib/seo/blog";

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const nowIso = new Date().toISOString();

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
    "/sitemap",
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

  const urls = [
    ...staticPaths.map((path) => ({
      loc: `${SITE_URL}${path}`,
      changefreq: "weekly",
      priority: path === "/" ? "1.0" : "0.8",
    })),
    ...TOOL_SEO_ENTRIES.map((tool) => ({
      loc: `${SITE_URL}/${tool.slug}`,
      changefreq: "weekly",
      priority: "0.9",
    })),
    ...BLOG_ENTRIES.map((post) => ({
      loc: `${SITE_URL}/blog/${post.slug}`,
      changefreq: "monthly",
      priority: "0.75",
    })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (url) => `  <url>
    <loc>${escapeXml(url.loc)}</loc>
    <lastmod>${nowIso}</lastmod>
    <changefreq>${url.changefreq}</changefreq>
    <priority>${url.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>`;

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
