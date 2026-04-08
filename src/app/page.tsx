import type { Metadata } from "next";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { buildMetadataWithOverrides } from "@/lib/seo/metadata";
import { HomeHero } from "@/components/landing/home-hero";
import { JsonLd } from "@/components/seo/json-ld";
import { buildOrganizationJsonLd, buildWebsiteJsonLd } from "@/lib/seo/jsonld";
import { HomeInteractiveSections } from "@/components/landing/home-interactive-sections";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadataWithOverrides({
    title: "Free PDF Tools Online | UnifyPDF",
    description:
      "Merge, split, compress, convert, sign, and secure PDFs online with fast, private tools for students, teams, and everyday document workflows.",
    path: "/",
    keywords: [
      "free pdf tools online",
      "merge pdf",
      "split pdf",
      "compress pdf",
      "pdf to word",
      "pdf workflow tools",
      "secure pdf tools",
      "unifypdf",
    ],
  });
}

export default function HomePage() {
  return (
    <main className="min-h-screen">
      <JsonLd data={buildOrganizationJsonLd()} />
      <JsonLd data={buildWebsiteJsonLd()} />
      <Navbar />
      <HomeHero />
      <HomeInteractiveSections />
      <Footer />
    </main>
  );
}
