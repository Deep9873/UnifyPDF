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
      workflowSteps={[
        "Identify the two or three document tasks the team repeats every day.",
        "Standardize one approved path for merge, compress, convert, and signing work.",
        "Use admin visibility and clear internal links so the same workflow is reused instead of reinvented.",
      ]}
      useCases={[
        "Sales proposals and contract packets",
        "Finance and invoice workflows that need compression or secure sharing",
        "Operations teams assembling reports, appendices, and signed PDFs",
      ]}
      relatedLinks={[
        { href: "/merge-pdf", label: "Merge PDF", description: "Assemble proposals, appendices, contracts, and reports faster." },
        { href: "/protect-pdf", label: "Protect PDF", description: "Secure sensitive files before client or vendor sharing." },
        { href: "/pdf-to-excel", label: "PDF to Excel", description: "Move table-heavy data into editable spreadsheet workflows." },
      ]}
    />
  );
}
