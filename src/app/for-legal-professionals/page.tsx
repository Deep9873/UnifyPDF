import type { Metadata } from "next";
import { buildMetadataWithOverrides } from "@/lib/seo/metadata";
import { PersonaLanding } from "@/components/seo/persona-landing";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadataWithOverrides({
    title: "PDF Tools for Legal Professionals - Secure and Accurate",
    description:
      "Legal-grade PDF workflows for case files, contracts, and exhibits. Merge, protect, and sign with secure processing designed for professional teams.",
    path: "/for-legal-professionals",
  });
}

export default function LegalLandingPage() {
  return (
    <PersonaLanding
      title="PDF Tools for Legal Professionals"
      subtitle="Prepare case files and contract packs with secure, high-throughput PDF operations."
      bullets={[
        "Merge multi-source evidence into structured bundles",
        "Protect privileged files before external sharing",
        "Sign and finalize agreements faster",
        "Maintain consistent output for court and client workflows",
      ]}
    />
  );
}

