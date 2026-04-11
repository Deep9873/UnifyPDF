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
      subtitle="This page is for students who need to compress assignments, merge references, convert PDFs for editing, and sign forms without turning basic document work into a whole side project."
      bullets={[
        "Compress large assignment files for upload portals",
        "Merge lecture notes and references into one clean PDF",
        "Convert PDF to Word for fast editing and revision",
        "Sign forms and submit documents from any device",
      ]}
      workflowSteps={[
        "Start with the task blocking submission, usually merge, compress, or convert.",
        "Use the smallest workflow that gets the file accepted by the portal or teacher.",
        "Review the final PDF once before upload so you do not lose marks to formatting or file-size errors.",
      ]}
      sections={[
        {
          heading: "Why students need a faster PDF workflow",
          paragraphs: [
            "Most student document problems are deadline problems. A file is too large five minutes before the portal closes, or an application form still needs a signature after the printer plan has already failed.",
            "That is why a good student workflow should be direct. Merge when the packet needs to stay together. Compress when the file is too big. Convert only when you really need to edit the text.",
          ],
        },
        {
          heading: "Where students lose the most time",
          paragraphs: [
            "The slowest pattern is bouncing between three or four tools without a clear order. One pass to merge, one pass to compress, another pass to rename the file, and then a last minute panic because the final upload still fails.",
            "A cleaner order fixes most of that. Build the final packet first, compress it second, then do one final review before upload.",
          ],
        },
      ]}
      useCases={[
        "Assignment portal uploads with strict file-size limits",
        "Combining notes, cover pages, references, and appendices into one PDF",
        "Signing scholarship, admission, and internship forms from mobile or laptop",
      ]}
      faqs={[
        { question: "What tool do students use most often?", answer: "Usually merge, compress, PDF to Word, and eSign workflows." },
        { question: "Should I compress before merging assignment files?", answer: "Usually no. Merge first, then compress the final packet if the portal has a limit." },
        { question: "Can I sign forms on mobile?", answer: "Yes. Browser based signing is usually enough for admissions and internship paperwork." },
      ]}
      relatedLinks={[
        { href: "/compress-pdf", label: "Compress PDF", description: "Shrink assignments and scanned forms for strict upload portals." },
        { href: "/merge-pdf", label: "Merge PDF", description: "Combine notes, appendices, and supporting pages into one file." },
        { href: "/pdf-to-word", label: "PDF to Word", description: "Turn reference PDFs into editable study drafts when needed." },
      ]}
      conclusion="Students usually do not need more document software. They need fewer steps between finished work and a successful submission."
    />
  );
}
