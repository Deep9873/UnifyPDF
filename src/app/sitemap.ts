import { BLOG_ENTRIES } from "@/lib/seo/blog";
import { SITE_URL } from "@/lib/seo/config";
import { CANONICAL_TOOL_ROUTES } from "@/lib/tool-registry";
import { CONTENT_LANDING_PAGES } from "@/lib/seo/content-pages";
import { MetadataRoute } from "next";

export const revalidate = 86400;
export const dynamic = "force-static";

const STATIC_PATHS = [
  { path: "/", priority: 1.0 },
  { path: "/tools", priority: 0.8 },
  { path: "/blog", priority: 0.8 },
  { path: "/pricing", priority: 0.8 },
  { path: "/about", priority: 0.8 },
  { path: "/adobe-acrobat-vs-unifypdf", priority: 0.8 },
  { path: "/best-alternative-to-ilovepdf", priority: 0.8 },
  { path: "/best-free-pdf-tools-in-2026", priority: 0.8 },
  { path: "/ilovepdf-vs-smallpdf-vs-unifypdf", priority: 0.8 },
  { path: "/is-it-safe-to-use-online-pdf-tools", priority: 0.8 },
  { path: "/smallpdf-vs-unifypdf", priority: 0.8 },
  { path: "/for-students", priority: 0.8 },
  { path: "/for-businesses", priority: 0.8 },
  { path: "/for-hr-teams", priority: 0.8 },
  { path: "/for-legal-professionals", priority: 0.8 },
];

// Tool IDs to exclude from sitemap (add any you want hidden from Google)
const EXCLUDED_TOOL_IDS = new Set([
  "youtube-downloader",
  "shorts-downloader",
  "reels-downloader",
  "instagram-post-downloader",
]);

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date("2026-04-08");

  const staticEntries = STATIC_PATHS.map(({ path, priority }) => ({
    url: `${SITE_URL}${path}`,
    lastModified,
    changeFrequency: "weekly" as const,
    priority,
  }));

  const toolEntries = CANONICAL_TOOL_ROUTES
    .filter((tool) => !EXCLUDED_TOOL_IDS.has(tool.toolId))
    .map((tool) => ({
      url: `${SITE_URL}/${tool.canonicalSlug}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    }));

  const contentEntries = CONTENT_LANDING_PAGES.map((page) => ({
    url: `${SITE_URL}/${page.slug}`,
    lastModified,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const blogEntries = BLOG_ENTRIES.map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    lastModified,
    changeFrequency: "weekly" as const,
    priority: 0.75,
  }));

  return [...staticEntries, ...toolEntries, ...contentEntries, ...blogEntries];
}
