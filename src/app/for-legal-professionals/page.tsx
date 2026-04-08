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
      workflowSteps={[
        "Start by assembling the exact pages and exhibits required for the case or agreement.",
        "Protect, review, and compare files before sending anything outside the firm or legal team.",
        "Standardize the same packaging flow so court-ready and client-ready documents stay consistent.",
      ]}
      useCases={[
        "Case bundles and exhibit preparation",
        "Contract review, finalization, and signature routing",
        "Secure client sharing for privileged or confidential records",
      ]}
      relatedLinks={[
        { href: "/merge-pdf", label: "Merge PDF", description: "Build structured case files and exhibit bundles." },
        { href: "/protect-pdf", label: "Protect PDF", description: "Secure privileged or confidential legal documents." },
        { href: "/compare-pdf", label: "Compare PDF", description: "Spot changes between drafts before final filing or signing." },
      ]}
    />
  );
}
