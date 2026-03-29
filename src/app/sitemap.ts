import type { MetadataRoute } from "next";
import { SITE_URL, TOOL_SEO_ENTRIES } from "@/lib/seo/config";
import { BLOG_ENTRIES } from "@/lib/seo/blog";

export const revalidate = 3600;

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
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

  const urls = [
    ...staticPaths.map((pathname) => ({
      url: `${SITE_URL}${pathname}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: pathname === "/" ? 1 : 0.8,
    })),
    ...TOOL_SEO_ENTRIES.map((tool) => ({
      url: `${SITE_URL}/${tool.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
    ...BLOG_ENTRIES.map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.75,
    })),
  ];

  return Array.from(new Map(urls.map((entry) => [entry.url, entry])).values()).sort((left, right) =>
    left.url.localeCompare(right.url)
  );
}
