import type { Metadata } from "next";
import { buildMetadataWithOverrides } from "@/lib/seo/metadata";
import { SimpleContentPage } from "@/components/layout/simple-content-page";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadataWithOverrides({
    title: "Cookie Policy - UnifyPDF PDF Tools",
    description:
      "Understand how UnifyPDF uses cookies for authentication, security, preferences, and analytics across PDF tool workflows.",
    path: "/cookie-policy",
  });
}

export default function CookiePolicyPage() {
  return (
    <SimpleContentPage
      title="Cookie Policy"
      intro="This Cookie Policy explains how UnifyPDF uses cookies and related browser storage technologies."
      points={[
        "Essential cookies: required for secure login sessions, request validation, and abuse protection.",
        "Preference cookies: store interface options such as tool preferences and UX choices.",
        "Operational analytics: used to understand performance patterns and improve reliability.",
        "We do not use cookies to sell personal data.",
        "You can manage cookie preferences through your browser settings.",
      ]}
    />
  );
}
