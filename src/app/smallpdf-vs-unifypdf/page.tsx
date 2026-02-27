import type { Metadata } from "next";
import { buildMetadataWithOverrides } from "@/lib/seo/metadata";
import { ComparisonTemplate } from "@/components/seo/comparison-template";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadataWithOverrides({
    title: "Smallpdf vs UnifyPDF - Full Feature Comparison",
    description: "Smallpdf vs UnifyPDF comparison for speed, security, file limits, and pricing. Choose the best PDF workflow platform for your personal or team use.",
    path: "/smallpdf-vs-unifypdf",
  });
}

export default function SmallpdfVsUnifypdfPage() {
  return (
    <ComparisonTemplate
      title="Smallpdf vs UnifyPDF"
      intro="This side-by-side comparison helps you choose the right PDF stack by operational needs, not marketing claims."
      competitor="Smallpdf"
      faq={[
        { question: "Is UnifyPDF better than Smallpdf?", answer: "For users prioritizing transparent controls and speed, UnifyPDF is a strong option." },
        { question: "Which has better free limits?", answer: "UnifyPDF is built to keep free workflows practical for routine tasks." },
        { question: "Can teams use UnifyPDF at scale?", answer: "Yes. Admin controls, logs, and role-based tooling support operational scale." },
        { question: "Do both support common PDF actions?", answer: "Yes. Merge, split, compress, convert, protect, and sign flows are supported." },
        { question: "How do I migrate?", answer: "Start with your top 1-2 recurring tasks and compare output quality/time directly." },
      ]}
    />
  );
}

