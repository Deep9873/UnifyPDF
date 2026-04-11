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
      subtitle="This page is for legal professionals who need to prepare case files, compare drafts, protect privileged documents, and assemble court-ready or client-ready PDF bundles with less rework."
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
      sections={[
        {
          heading: "Why legal workflows need clean packaging",
          paragraphs: [
            "Legal teams often work with documents that are time sensitive, sensitive in substance, or both. That means the packaging workflow matters just as much as the content. A wrong page order or a missing exhibit creates unnecessary risk.",
            "Clear PDF workflows help the legal team keep the file structure dependable before the document ever reaches a client, court, or outside party.",
          ],
        },
        {
          heading: "What legal teams usually prioritize",
          paragraphs: [
            "They need document control, not just conversion. That means reliable merge paths, exact page extraction, secure sharing, draft comparison, and clean final signing when the agreement is ready.",
            "For privileged or confidential material, the safest available workflow matters more than convenience marketing. Browser side tools are useful where possible, and secure server processing matters where heavier jobs require it.",
          ],
        },
      ]}
      useCases={[
        "Case bundles and exhibit preparation",
        "Contract review, finalization, and signature routing",
        "Secure client sharing for privileged or confidential records",
      ]}
      faqs={[
        { question: "Which tools matter most for legal teams?", answer: "Merge, compare, protect, extract, and eSign workflows are usually the core set." },
        { question: "Why does exact page order matter so much?", answer: "Because one wrong exhibit or missing section can create confusion or extra risk later." },
        { question: "Are browser first tools useful for legal work?", answer: "Yes, when the task supports local processing and the file is sensitive." },
      ]}
      relatedLinks={[
        { href: "/merge-pdf", label: "Merge PDF", description: "Build structured case files and exhibit bundles." },
        { href: "/protect-pdf", label: "Protect PDF", description: "Secure privileged or confidential legal documents." },
        { href: "/compare-pdf", label: "Compare PDF", description: "Spot changes between drafts before final filing or signing." },
      ]}
      conclusion="Legal PDF workflows should reduce uncertainty, not add more of it. Clean packaging and careful review still do most of the heavy lifting."
    />
  );
}
