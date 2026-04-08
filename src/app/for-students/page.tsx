import type { Metadata } from "next";
import { buildMetadataWithOverrides } from "@/lib/seo/metadata";
import { PersonaLanding } from "@/components/seo/persona-landing";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadataWithOverrides({
    title: "PDF Tools for Students - Fast, Free, Secure | UnifyPDF",
    description:
      "PDF tools built for students: merge, compress, convert, and sign assignments quickly with secure online processing and no complicated setup.",
    path: "/for-students",
  });
}

export default function StudentsLandingPage() {
  return (
    <PersonaLanding
      title="PDF Tools for Students"
      subtitle="Handle assignments, applications, and notes with quick PDF workflows designed for speed and clarity."
      bullets={[
        "Compress large assignment files for upload portals",
        "Merge lecture notes and references into one clean PDF",
        "Convert PDF to Word for fast editing and revision",
        "Sign forms and submit documents from any device",
      ]}
      workflowSteps={[
        "Start with the task blocking submission: usually merge, compress, or convert.",
        "Use the smallest workflow that gets the file accepted by the portal or teacher.",
        "Review the final PDF once before upload so you do not lose marks to formatting or file-size errors.",
      ]}
      useCases={[
        "Assignment portal uploads with strict file-size limits",
        "Combining notes, cover pages, references, and appendices into one PDF",
        "Signing scholarship, admission, and internship forms from mobile or laptop",
      ]}
      relatedLinks={[
        { href: "/compress-pdf", label: "Compress PDF", description: "Shrink assignments and scanned forms for strict upload portals." },
        { href: "/merge-pdf", label: "Merge PDF", description: "Combine notes, appendices, and supporting pages into one file." },
        { href: "/pdf-to-word", label: "PDF to Word", description: "Turn reference PDFs into editable study drafts when needed." },
      ]}
    />
  );
}
