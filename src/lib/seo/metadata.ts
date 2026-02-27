import type { Metadata } from "next";
import { SITE_URL, TOOL_SEO_MAP, type ToolSeoEntry } from "@/lib/seo/config";

type BuildMetadataArgs = {
  title: string;
  description: string;
  path: string;
  ogTitle?: string;
  ogDescription?: string;
  countryCode?: string;
  keywords?: string[];
};

export function absoluteUrl(path: string) {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_URL}${cleanPath}`;
}

export function buildMetadata(args: BuildMetadataArgs): Metadata {
  const canonical = absoluteUrl(args.path);
  const ogTitle = args.ogTitle || args.title;
  const ogDescription = args.ogDescription || args.description;
  const country = args.countryCode?.toUpperCase() || "US";

  return {
    title: args.title,
    description: args.description,
    keywords: args.keywords,
    metadataBase: new URL(SITE_URL),
    alternates: {
      canonical,
      languages: {
        "en-US": canonical,
        "en-IN": canonical,
        "x-default": canonical,
      },
    },
    openGraph: {
      title: ogTitle,
      description: ogDescription,
      url: canonical,
      siteName: "UnifyPDF",
      type: "website",
      locale: "en_US",
      images: [{ url: absoluteUrl(`/og/${args.path.replace(/^\//, "")}`), width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: ogDescription,
      images: [absoluteUrl(`/og/${args.path.replace(/^\//, "")}`)],
    },
    robots: {
      index: true,
      follow: true,
      nocache: false,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    other: {
      "geo.region": country,
    },
  };
}

export function buildToolMetadataBySlug(slug: string): Metadata | null {
  const entry = TOOL_SEO_MAP.get(slug);
  if (!entry) return null;
  return buildMetadata({
    title: entry.title,
    description: entry.description,
    path: `/${entry.slug}`,
    keywords: entry.keywords,
  });
}

export function getToolBySlug(slug: string): ToolSeoEntry | null {
  return TOOL_SEO_MAP.get(slug) || null;
}
