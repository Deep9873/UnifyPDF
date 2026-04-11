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
      subtitle="This page is for businesses that want predictable PDF workflows for contracts, invoices, proposals, onboarding packs, and internal reporting without building a complicated document stack first."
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
      sections={[
        {
          heading: "Why business teams need consistency more than novelty",
          paragraphs: [
            "The cost of document friction inside a business is not just time. It shows up as late proposals, missed signatures, broken uploads, and support messages that keep repeating because every team member solved the last file differently.",
            "A good business PDF stack does not need to feel flashy. It needs to be easy to repeat under pressure.",
          ],
        },
        {
          heading: "Common business workflows that benefit first",
          paragraphs: [
            "Sales teams need clean proposal packets. Finance teams need smaller invoices and statements. Operations teams need one place to merge reports and appendices. HR teams need files that can be signed, protected, and returned quickly.",
            "Those are all ordinary jobs, but they pile up fast. The cleaner the workflow, the less document work leaks into everyone else's day.",
          ],
        },
      ]}
      useCases={[
        "Sales proposals and contract packets",
        "Finance and invoice workflows that need compression or secure sharing",
        "Operations teams assembling reports, appendices, and signed PDFs",
      ]}
      faqs={[
        { question: "What should a business standardize first?", answer: "Start with the highest volume workflows such as merge, compress, sign, and one common conversion path." },
        { question: "Are browser only tools useful for business files?", answer: "Yes, especially when a local workflow is enough and the file is sensitive." },
        { question: "Why does consistency matter so much?", answer: "Because every repeated workflow that stays unclear becomes a support issue later." },
      ]}
      relatedLinks={[
        { href: "/merge-pdf", label: "Merge PDF", description: "Assemble proposals, appendices, contracts, and reports faster." },
        { href: "/protect-pdf", label: "Protect PDF", description: "Secure sensitive files before client or vendor sharing." },
        { href: "/pdf-to-excel", label: "PDF to Excel", description: "Move table-heavy data into editable spreadsheet workflows." },
      ]}
      conclusion="Business document work becomes manageable when the workflow is obvious, the output is predictable, and support does not have to decode a new file path every week."
    />
  );
}
