import { SITE_URL, TOOL_SEO_ENTRIES } from "@/lib/seo/config";
import { BLOG_ENTRIES } from "@/lib/seo/blog";

export const runtime = "nodejs";
export const revalidate = 3600;

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function sanitizeXmlText(value: string): string {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

function buildXmlResponseBody(nowIso: string): string {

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

  const dedupedUrls = Array.from(
    new Map(urls.map((url) => [url.loc, url])).values()
  ).sort((left, right) => left.loc.localeCompare(right.loc));

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${dedupedUrls
  .map(
    (url) => `  <url>
    <loc>${escapeXml(sanitizeXmlText(url.loc))}</loc>
    <lastmod>${nowIso}</lastmod>
    <changefreq>${url.changefreq}</changefreq>
    <priority>${url.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>`;
}

export async function GET() {
  const nowIso = new Date().toISOString();
  const xml = buildXmlResponseBody(nowIso);
  const body = new TextEncoder().encode(xml);

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/xml; charset=utf-8",
      "Content-Length": String(body.byteLength),
      "Content-Disposition": 'inline; filename="sitemap.xml"',
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
      "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'; sandbox",
    },
  });
}
