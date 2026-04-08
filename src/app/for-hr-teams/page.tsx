import type { Metadata } from "next";
import { buildMetadataWithOverrides } from "@/lib/seo/metadata";
import { PersonaLanding } from "@/components/seo/persona-landing";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadataWithOverrides({
    title: "PDF Tools for HR Teams - Hiring and Docs Automation",
    description:
      "HR-focused PDF tools for onboarding, policy signatures, and secure candidate document handling. Simplify high-volume HR workflows online.",
    path: "/for-hr-teams",
  });
}

export default function HrLandingPage() {
  return (
    <PersonaLanding
      title="PDF Tools for HR Teams"
      subtitle="Manage onboarding packets, signed documents, and policy updates with fast PDF automation."
      bullets={[
        "Merge onboarding packets and policy documents",
        "Collect and manage signed HR forms quickly",
        "Protect sensitive candidate records",
        "Compress files for ATS and HRIS uploads",
      ]}
      workflowSteps={[
        "Build one repeatable workflow for offer letters, onboarding packets, and HR forms.",
        "Compress and secure files before sending them through ATS, HRIS, or email channels.",
        "Use browser-based signing and PDF packaging to reduce printing and rescanning.",
      ]}
      useCases={[
        "Candidate document collection and upload",
        "Signed policy acknowledgements and onboarding packs",
        "Secure handling of payroll, ID, and compliance PDFs",
      ]}
      relatedLinks={[
        { href: "/merge-pdf", label: "Merge PDF", description: "Assemble onboarding and policy packets into one clean document." },
        { href: "/esign-pdf", label: "eSign PDF", description: "Handle signed HR forms without sending people back to a printer." },
        { href: "/compress-pdf", label: "Compress PDF", description: "Keep ATS and HRIS uploads under strict file-size limits." },
      ]}
    />
  );
}
