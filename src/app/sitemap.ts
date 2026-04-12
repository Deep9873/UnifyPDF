import { BLOG_ENTRIES } from "@/lib/seo/blog";
import { SITE_URL } from "@/lib/seo/config";
import { getEnabledPublicToolIds } from "@/lib/public-tool-catalog";
import { CANONICAL_TOOL_ROUTES } from "@/lib/tool-registry";
import { CONTENT_LANDING_PAGES } from "@/lib/seo/content-pages";
import { MetadataRoute } from "next";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date("2026-04-08");
  const enabledToolIds = new Set(await getEnabledPublicToolIds());
  const toolEntries = CANONICAL_TOOL_ROUTES.filter((tool) => enabledToolIds.has(tool.toolId));

  return [
    // Static paths
    { url: `${SITE_URL}/`, lastModified, changeFrequency: "weekly", priority: 1.0 },
    { url: `${SITE_URL}/tools`, lastModified, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/blog`, lastModified, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/pricing`, lastModified, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/about`, lastModified, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/adobe-acrobat-vs-unifypdf`, lastModified, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/best-alternative-to-ilovepdf`, lastModified, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/best-free-pdf-tools-in-2026`, lastModified, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/ilovepdf-vs-smallpdf-vs-unifypdf`, lastModified, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/is-it-safe-to-use-online-pdf-tools`, lastModified, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/smallpdf-vs-unifypdf`, lastModified, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/for-students`, lastModified, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/for-businesses`, lastModified, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/for-hr-teams`, lastModified, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/for-legal-professionals`, lastModified, changeFrequency: "weekly", priority: 0.8 },

    // Tool pages
    ...toolEntries.map((tool) => ({
      url: `${SITE_URL}/${tool.canonicalSlug}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),

    // Content landing pages
    ...CONTENT_LANDING_PAGES.map((page) => ({
      url: `${SITE_URL}/${page.slug}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),

    // Blog posts
    ...BLOG_ENTRIES.map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.75,
    })),
  ];
}
