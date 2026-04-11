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
      subtitle="This page is for HR teams managing offer letters, onboarding packs, signed policies, ID documents, and application files that need to move quickly without getting messy."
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
      sections={[
        {
          heading: "Where HR teams feel document friction first",
          paragraphs: [
            "HR work involves many documents that look small in isolation but heavy in total. Offer letters, onboarding packets, IDs, signed acknowledgements, tax forms, policy updates, and candidate attachments all need to move through a workflow that people can actually follow.",
            "That is why simple PDF operations matter so much in HR. They reduce delay without asking the team to become document specialists.",
          ],
        },
        {
          heading: "Privacy and speed both matter here",
          paragraphs: [
            "HR documents often contain personal data, so a browser first workflow is valuable when the task supports it. At the same time, the team still needs speed because onboarding and hiring rarely slow down for document cleanup.",
            "The best fit is usually a short workflow that keeps sensitive handling in mind instead of treating every file like it carries the same risk.",
          ],
        },
      ]}
      useCases={[
        "Candidate document collection and upload",
        "Signed policy acknowledgements and onboarding packs",
        "Secure handling of payroll, ID, and compliance PDFs",
      ]}
      faqs={[
        { question: "What is the most useful HR tool set?", answer: "Merge, compress, eSign, and protect workflows cover a large share of HR document tasks." },
        { question: "Should HR use browser only tools when possible?", answer: "Yes, especially for sensitive files where a local workflow is enough." },
        { question: "Why do HR teams need compression so often?", answer: "Because ATS, HRIS, and email handoffs often have strict file-size limits." },
      ]}
      relatedLinks={[
        { href: "/merge-pdf", label: "Merge PDF", description: "Assemble onboarding and policy packets into one clean document." },
        { href: "/esign-pdf", label: "eSign PDF", description: "Handle signed HR forms without sending people back to a printer." },
        { href: "/compress-pdf", label: "Compress PDF", description: "Keep ATS and HRIS uploads under strict file-size limits." },
      ]}
      conclusion="HR teams should not lose time to avoidable PDF friction when the real job is onboarding, hiring, and keeping records clean."
    />
  );
}
