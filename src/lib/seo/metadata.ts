import type { Metadata } from "next";
import { SITE_URL, TOOL_SEO_MAP, type ToolSeoEntry } from "@/lib/seo/config";
import { prisma } from "@/lib/prisma";
import { PDF_TOOLS } from "@/lib/constants";
import { getCanonicalToolRouteBySlug } from "@/lib/tool-registry";

type BuildMetadataArgs = {
  title: string;
  description: string;
  path: string;
  ogTitle?: string;
  ogDescription?: string;
  countryCode?: string;
  keywords?: string[];
};

type SeoOverride = {
  title?: string;
  description?: string;
  keywords?: string[];
  noindex?: boolean;
  nofollow?: boolean;
  canonicalPath?: string;
};

export function absoluteUrl(path: string) {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${SITE_URL}${cleanPath}`;
}

function normalizePath(path: string): string {
  if (!path) return "/";
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return normalized.replace(/\/+$/, "") || "/";
}

function parseKeywords(value: unknown): string[] | undefined {
  if (Array.isArray(value)) {
    return value
      .map((x) => String(x || "").trim())
      .filter(Boolean);
  }
  if (typeof value === "string") {
    return value
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
  }
  return undefined;
}

async function getPageSeoOverride(path: string): Promise<SeoOverride | null> {
  try {
    const key = `seo:${normalizePath(path)}`;
    const row = await prisma.siteContent.findUnique({
      where: { key },
      select: { value: true },
    });
    if (!row || !row.value || typeof row.value !== "object" || Array.isArray(row.value)) {
      return null;
    }

    const raw = row.value as Record<string, unknown>;
    const title = typeof raw.title === "string" ? raw.title.trim() : undefined;
    const description = typeof raw.description === "string" ? raw.description.trim() : undefined;
    const keywords = parseKeywords(raw.keywords);
    const canonicalPath =
      typeof raw.canonicalPath === "string" && raw.canonicalPath.trim()
        ? normalizePath(raw.canonicalPath)
        : undefined;

    return {
      title: title || undefined,
      description: description || undefined,
      keywords,
      noindex: Boolean(raw.noindex),
      nofollow: Boolean(raw.nofollow),
      canonicalPath,
    };
  } catch {
    return null;
  }
}

function buildStaticMetadata(args: BuildMetadataArgs): Metadata {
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

export function buildMetadata(args: BuildMetadataArgs): Metadata {
  return buildStaticMetadata(args);
}

export async function buildMetadataWithOverrides(args: BuildMetadataArgs): Promise<Metadata> {
  const override = await getPageSeoOverride(args.path);
  const merged: BuildMetadataArgs = {
    ...args,
    path: override?.canonicalPath || args.path,
    title: override?.title || args.title,
    description: override?.description || args.description,
    keywords: override?.keywords?.length ? override.keywords : args.keywords,
  };

  const metadata = buildStaticMetadata(merged);
  if (override?.noindex || override?.nofollow) {
    metadata.robots = {
      index: !override.noindex,
      follow: !override.nofollow,
      nocache: false,
      googleBot: {
        index: !override.noindex,
        follow: !override.nofollow,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    };
  }

  return metadata;
}

export async function buildToolMetadataBySlug(slug: string): Promise<Metadata | null> {
  const entry = TOOL_SEO_MAP.get(slug);
  if (entry) {
    return buildMetadataWithOverrides({
      title: entry.title,
      description: entry.description,
      path: `/${entry.slug}`,
      keywords: entry.keywords,
    });
  }

  const route = getCanonicalToolRouteBySlug(slug);
  if (!route) return null;

  const tool = PDF_TOOLS.find((item) => item.id === route.toolId);
  if (!tool) return null;

  return buildMetadataWithOverrides({
    title: `${tool.name} Online Free | UnifyPDF`,
    description: `${tool.description}. Fast, secure browser workflow for modern teams and everyday document tasks.`,
    path: `/${route.canonicalSlug}`,
    keywords: [
      tool.name,
      `${tool.name} online`,
      `${tool.name} free`,
      `${tool.name.toLowerCase()} workflow`,
      "free pdf tools",
      "unifypdf",
    ],
  });
}

export function getToolBySlug(slug: string): ToolSeoEntry | null {
  return TOOL_SEO_MAP.get(slug) || null;
}
