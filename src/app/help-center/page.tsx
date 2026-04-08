import type { Metadata } from "next";
import { buildMetadataWithOverrides } from "@/lib/seo/metadata";
import { SimpleContentPage } from "@/components/layout/simple-content-page";

export async function generateMetadata(): Promise<Metadata> {
  const meta = await buildMetadataWithOverrides({
    title: "Help Center - UnifyPDF",
    description: "Get help with UnifyPDF tools, account setup, subscriptions, and troubleshooting guides.",
    path: "/help-center",
  });
  return {
    ...meta,
    robots: { index: false, follow: true },
  };
}

export default function HelpCenterPage() {
  return (
    <SimpleContentPage
      title="Help Center"
      intro="Find support resources for tools, account management, and troubleshooting."
      points={[
        "Tool usage guides for merge, split, compress, convert, and sign.",
        "Subscription and billing help for Free and Pro plans.",
        "For unresolved issues, contact us on Instagram: https://instagram.com/unifypdf",
      ]}
    />
  );
}
