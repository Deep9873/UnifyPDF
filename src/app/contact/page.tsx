import type { Metadata } from "next";
import { buildMetadataWithOverrides } from "@/lib/seo/metadata";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { ContactTicketClient } from "@/components/support/contact-ticket-client";

export async function generateMetadata(): Promise<Metadata> {
  const meta = await buildMetadataWithOverrides({
    title: "Contact and Support Tickets - UnifyPDF",
    description:
      "Create support tickets for UnifyPDF tools, track updates, and share screenshots with our support team.",
    path: "/contact",
  });
  return {
    ...meta,
    robots: { index: false, follow: true },
  };
}

export default function ContactPage() {
  return (
    <main className="min-h-screen">
      <Navbar />
      <ContactTicketClient />
      <Footer />
    </main>
  );
}
