import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ToolSeoPage } from "@/components/seo/tool-seo-page";
import { buildToolMetadataBySlug, getToolBySlug } from "@/lib/seo/metadata";
import { TOOL_SEO_ENTRIES } from "@/lib/seo/config";

type Props = {
  params: Promise<{ toolSlug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { toolSlug } = await params;
  const meta = await buildToolMetadataBySlug(toolSlug);
  if (!meta) {
    return {
      title: "Page Not Found - UnifyPDF",
      robots: { index: false, follow: false },
    };
  }
  return meta;
}

export async function generateStaticParams() {
  return TOOL_SEO_ENTRIES.map((x) => ({ toolSlug: x.slug }));
}

export default async function ToolLandingPage({ params }: Props) {
  const { toolSlug } = await params;
  const tool = getToolBySlug(toolSlug);
  if (!tool) notFound();
  return <ToolSeoPage tool={tool} />;
}
