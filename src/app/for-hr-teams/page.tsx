import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/metadata";
import { PersonaLanding } from "@/components/seo/persona-landing";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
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
    />
  );
}

