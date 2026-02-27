import type { Metadata } from "next";
import { buildMetadataWithOverrides } from "@/lib/seo/metadata";
import { PersonaLanding } from "@/components/seo/persona-landing";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadataWithOverrides({
    title: "PDF Tools for Businesses - Secure Team Workflows",
    description:
      "Business-ready PDF stack for operations, sales, and support teams. Merge, compress, convert, and protect documents with reliable processing.",
    path: "/for-businesses",
  });
}

export default function BusinessesLandingPage() {
  return (
    <PersonaLanding
      title="PDF Tools for Businesses"
      subtitle="Operational PDF workflows with secure processing, fast output, and predictable team usage."
      bullets={[
        "Standardize document pipelines for internal and external sharing",
        "Reduce contract and proposal turnaround time",
        "Protect confidential files with password controls",
        "Scale workflows with admin controls and analytics",
      ]}
    />
  );
}

