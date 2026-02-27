import type { Metadata } from "next";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import {
  HeroSection,
  FeatureGrid,
  HowItWorks,
  TestimonialsSection,
  PricingSection,
  FAQSection,
  CTASection,
} from "@/components/landing/sections";
import { buildMetadataWithOverrides } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadataWithOverrides({
    title:
      "UnifyPDF - Free PDF Tools Online for Merge, Split, Compress, Convert, eSign and Secure Document Workflows Better Than iLovePDF, Smallpdf, Adobe Acrobat Online, PDF24 and DocHub",
    description:
      "UnifyPDF helps teams and individuals merge, split, compress, convert, protect, unlock, rotate, watermark, and eSign PDFs with fast secure processing, no watermark output, and practical free usage limits - a modern alternative to iLovePDF, Smallpdf, Adobe Acrobat Online, PDF24 Tools, and DocHub.",
    path: "/",
    keywords: [
      "unifypdf",
      "pdf tools",
      "online pdf tools",
      "free pdf tools",
      "merge pdf online",
      "split pdf online",
      "compress pdf online",
      "pdf to word online",
      "word to pdf online",
      "jpg to pdf online",
      "pdf to jpg online",
      "rotate pdf online",
      "protect pdf online",
      "unlock pdf online",
      "add watermark to pdf",
      "esign pdf online",
      "html to pdf online",
      "ocr pdf online",
      "organize pdf pages",
      "pdf metadata editor",
      "view pdf metadata",
      "crop pdf online",
      "page numbers pdf",
      "ppt to pdf online",
      "excel to pdf online",
      "secure pdf processing",
      "no watermark pdf",
      "no signup pdf tools",
      "fast pdf converter",
      "business pdf software",
      "student pdf tools",
      "hr pdf tools",
      "legal pdf tools",
      "contract pdf tools",
      "document automation",
      "pdf workflow automation",
      "ilovepdf alternative",
      "smallpdf alternative",
      "adobe acrobat online alternative",
      "pdf24 tools alternative",
      "dochub alternative",
      "best pdf tools",
      "pdf editor alternative",
      "pdf utility website",
      "cloud pdf tools",
      "browser pdf tools",
      "high quality pdf compression",
      "target size pdf compression",
      "combine pdf files free",
      "extract pages from pdf",
      "encrypt pdf with password",
      "remove password from pdf",
      "sign documents online free",
      "convert images to pdf",
      "convert pdf to editable word",
    ],
  });
}

export default function HomePage() {
  return (
    <main className="min-h-screen">
      <Navbar />
      <HeroSection />
      <FeatureGrid />
      <HowItWorks />
      <TestimonialsSection />
      <PricingSection />
      <FAQSection />
      <CTASection />
      <Footer />
    </main>
  );
}
