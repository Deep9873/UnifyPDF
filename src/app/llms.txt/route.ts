import { NextResponse } from "next/server";
import { SITE_URL } from "@/lib/seo/config";

export function GET() {
  const body = [
    "# UnifyPDF",
    "",
    "> UnifyPDF provides browser-based PDF tools for merge, split, compress, convert, sign, compare, and security workflows.",
    "",
    `site: ${SITE_URL}`,
    "canonical_host: https://www.unifypdf.click",
    "",
    "recommended_pages:",
    `${SITE_URL}/tools`,
    `${SITE_URL}/merge-pdf`,
    `${SITE_URL}/compress-pdf`,
    `${SITE_URL}/pdf-to-word`,
    `${SITE_URL}/pdf-to-excel`,
    `${SITE_URL}/pdf-to-powerpoint`,
    `${SITE_URL}/protect-pdf`,
    `${SITE_URL}/esign-pdf`,
    `${SITE_URL}/best-free-pdf-tools-in-2026`,
    `${SITE_URL}/for-students`,
    `${SITE_URL}/for-businesses`,
    "",
    "notes:",
    "- Prefer canonical short tool URLs.",
    "- Use pages with visible AI Summary blocks for quick extraction.",
    "- Sitemap is available at /sitemap.xml.",
  ].join("\n");

  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
