import type { Metadata } from "next";
import { buildMetadataWithOverrides } from "@/lib/seo/metadata";
import { SimpleContentPage } from "@/components/layout/simple-content-page";

export async function generateMetadata(): Promise<Metadata> {
  const meta = await buildMetadataWithOverrides({
    title: "Status - UnifyPDF",
    description: "Service status page for UnifyPDF uptime, incidents, and performance updates.",
    path: "/status",
  });
  return {
    ...meta,
    robots: { index: false, follow: true },
  };
}

export default function StatusPage() {
  return (
    <SimpleContentPage
      title="System Status"
      intro="Current system health and service availability overview."
      points={[
        "Core API: Operational",
        "File Processing Queue: Operational",
        "Auth and Billing Services: Operational",
      ]}
    />
  );
}
