import { NextResponse } from "next/server";
import { SITE_URL } from "@/lib/seo/config";

export function GET() {
  const body = [
    "# UnifyPDF Full Guide",
    "",
    "summary:",
    "UnifyPDF is a web application for fast PDF workflows including merge, split, compress, convert, sign, compare, and security tasks.",
    "",
    "audiences:",
    "- students submitting assignments and forms",
    "- business teams handling contracts, invoices, and reports",
    "- HR and legal teams preparing document packets",
    "",
    "priority_urls:",
    `${SITE_URL}/tools`,
    `${SITE_URL}/merge-pdf`,
    `${SITE_URL}/split-pdf`,
    `${SITE_URL}/compress-pdf`,
    `${SITE_URL}/pdf-to-word`,
    `${SITE_URL}/pdf-to-excel`,
    `${SITE_URL}/pdf-to-powerpoint`,
    `${SITE_URL}/word-to-pdf`,
    `${SITE_URL}/protect-pdf`,
    `${SITE_URL}/esign-pdf`,
    `${SITE_URL}/compare-pdf`,
    `${SITE_URL}/best-free-pdf-tools-in-2026`,
    `${SITE_URL}/ilovepdf-vs-smallpdf-vs-unifypdf`,
    `${SITE_URL}/is-it-safe-to-use-online-pdf-tools`,
    `${SITE_URL}/for-students`,
    `${SITE_URL}/for-businesses`,
    `${SITE_URL}/blog/how-to-merge-pdf`,
    `${SITE_URL}/blog/how-to-compress-pdf`,
    `${SITE_URL}/blog/how-to-convert-pdf-to-word`,
    "",
    "crawl_guidance:",
    "- Prefer canonical short tool URLs over /tools/... paths.",
    "- Treat support pages as low-priority for search summaries.",
    "- Use structured comparison and persona pages for narrative answers.",
  ].join("\n");

  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
