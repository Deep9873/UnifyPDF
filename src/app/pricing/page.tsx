import type { Metadata } from "next";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { PricingSection } from "@/components/landing/sections";

export const metadata: Metadata = {
    title: "Pricing - UnifyPDF",
    description: "Simple, transparent pricing. Start free, upgrade when you need more power.",
};

export default function PricingPage() {
    return (
        <main className="min-h-screen">
            <Navbar />
            <div className="pt-16">
                <PricingSection />
            </div>
            <Footer />
        </main>
    );
}
