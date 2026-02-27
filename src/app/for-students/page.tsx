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
    />
  );
}

