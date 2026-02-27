import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo/metadata";
import { SimpleContentPage } from "@/components/layout/simple-content-page";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: "Status - UnifyPDF",
    description: "Service status page for UnifyPDF uptime, incidents, and performance updates.",
    path: "/status",
  });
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

