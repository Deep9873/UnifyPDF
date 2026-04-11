import type { Metadata } from "next";
import { LongFormInfoPage } from "@/components/content/long-form-info-page";
import { buildMetadataWithOverrides } from "@/lib/seo/metadata";
import { INFO_PAGES } from "@/lib/content/info-pages";

const page = INFO_PAGES.about;

export async function generateMetadata(): Promise<Metadata> {
  const meta = await buildMetadataWithOverrides({
    title: `${page.title} | UnifyPDF`,
    description: page.description,
    path: page.path,
  });

  return page.noindex ? { ...meta, robots: { index: false, follow: true } } : meta;
}

export default function AboutPage() {
  return (
    <LongFormInfoPage
      title={page.title}
      path={page.path}
      summary={page.summary}
      intro={page.intro}
      sections={page.sections}
      faqs={page.faqs}
      internalLinks={page.internalLinks}
      supportChannels={page.supportChannels}
      conclusion={page.conclusion}
    />
  );
}
