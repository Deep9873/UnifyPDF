import type { Metadata } from "next";
import { buildMetadataWithOverrides } from "@/lib/seo/metadata";
import { SimpleContentPage } from "@/components/layout/simple-content-page";

export async function generateMetadata(): Promise<Metadata> {
  const meta = await buildMetadataWithOverrides({
    title: "Careers - UnifyPDF (Currently Not Hiring)",
    description:
      "Careers at UnifyPDF. We are currently not hiring. Follow us on Instagram for future openings in product, engineering, and growth.",
    path: "/careers",
  });
  return {
    ...meta,
    robots: { index: false, follow: true },
  };
}

export default function CareersPage() {
  return (
    <SimpleContentPage
      title="Careers at UnifyPDF"
      intro="We are currently not hiring. UnifyPDF is still growing, and we will publish openings when new roles are available."
      points={[
        "Current status: No open positions at this time.",
        "Future roles may include product engineering, backend systems, and growth operations.",
        "For future opportunities and updates, follow and message us on Instagram: https://instagram.com/unifypdf",
      ]}
    />
  );
}
