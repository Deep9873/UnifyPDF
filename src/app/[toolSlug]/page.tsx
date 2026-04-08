import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { buildToolMetadataBySlug, buildMetadataWithOverrides } from "@/lib/seo/metadata";
import { getCanonicalToolRouteBySlug, CANONICAL_TOOL_ROUTES } from "@/lib/tool-registry";
import { TOOL_PAGE_COMPONENTS } from "@/lib/tool-page-components";
import { CONTENT_LANDING_PAGES, CONTENT_LANDING_PAGE_MAP } from "@/lib/seo/content-pages";
import { ContentLandingTemplate } from "@/components/seo/content-landing-template";

const TOOL_ROUTE_IDS = new Set(CANONICAL_TOOL_ROUTES.map((route) => route.canonicalSlug));

type Props = {
  params: Promise<{ toolSlug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { toolSlug } = await params;
  const route = getCanonicalToolRouteBySlug(toolSlug);
  if (route && toolSlug !== route.canonicalSlug) {
    return {
      title: "Redirecting - UnifyPDF",
      robots: { index: false, follow: true },
    };
  }

  if (route && TOOL_ROUTE_IDS.has(route.canonicalSlug)) {
    const meta = await buildToolMetadataBySlug(route.canonicalSlug);
    if (meta) return meta;
  }

  const contentPage = CONTENT_LANDING_PAGE_MAP.get(toolSlug);
  if (contentPage) {
    return await buildMetadataWithOverrides({
      title: contentPage.title,
      description: contentPage.description,
      path: `/${contentPage.slug}`,
    });
  }

  return {
    title: "Page Not Found - UnifyPDF",
    robots: { index: false, follow: false },
  };
}

export async function generateStaticParams() {
  return [
    ...CANONICAL_TOOL_ROUTES.map((route) => ({ toolSlug: route.canonicalSlug })),
    ...CONTENT_LANDING_PAGES.map((page) => ({ toolSlug: page.slug })),
  ];
}

export default async function ToolOrContentPage({ params }: Props) {
  const { toolSlug } = await params;
  const route = getCanonicalToolRouteBySlug(toolSlug);

  if (route) {
    if (toolSlug !== route.canonicalSlug) {
      redirect(`/${route.canonicalSlug}`);
    }

    const ToolComponent = TOOL_PAGE_COMPONENTS[route.toolId as keyof typeof TOOL_PAGE_COMPONENTS];
    if (!ToolComponent) notFound();
    return <ToolComponent />;
  }

  const contentPage = CONTENT_LANDING_PAGE_MAP.get(toolSlug);
  if (contentPage) {
    return <ContentLandingTemplate page={contentPage} />;
  }

  notFound();
}
