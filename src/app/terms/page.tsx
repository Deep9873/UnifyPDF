import type { Metadata } from "next";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { buildMetadataWithOverrides } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
    return buildMetadataWithOverrides({
        title: "Terms of Service - UnifyPDF PDF Tools",
        description: "Terms governing use of UnifyPDF tools, subscriptions, account responsibilities, and service limitations.",
        path: "/terms",
    });
}

export default function TermsPage() {
    return (
        <main className="min-h-screen">
            <Navbar />
            <div className="pt-32 pb-20 px-4 max-w-4xl mx-auto">
                <h1 className="text-4xl font-black mb-8">Terms of <span className="gradient-text">Service</span></h1>

                <div className="prose prose-slate max-w-none space-y-6 text-gray-600">
                    <section>
                        <h2 className="text-2xl font-bold text-gray-900 mb-3">1. Acceptance of Terms</h2>
                        <p>By accessing or using UnifyPDF, you agree to these Terms of Service and any related policies referenced by this site.</p>
                    </section>

                    <section>
                        <h2 className="text-2xl font-bold text-gray-900 mb-3">2. Service Description</h2>
                        <p>UnifyPDF offers online PDF tools including merge, split, compress, convert, protect, unlock, sign, redact, and other document workflows. Services are provided on an as-available basis and may evolve over time.</p>
                    </section>

                    <section>
                        <h2 className="text-2xl font-bold text-gray-900 mb-3">3. Acceptable Use</h2>
                        <p>You agree not to use the platform for unlawful activity, unauthorized access attempts, abuse of system limits, malware distribution, or processing content you do not have rights to handle.</p>
                    </section>

                    <section>
                        <h2 className="text-2xl font-bold text-gray-900 mb-3">4. Accounts and Subscriptions</h2>
                        <p>Some capabilities are available only to authenticated or paid users. Subscription terms, plan limits, and pricing can change. You are responsible for maintaining accurate account information and secure credentials.</p>
                    </section>

                    <section>
                        <h2 className="text-2xl font-bold text-gray-900 mb-3">5. Data and File Responsibility</h2>
                        <p>You are responsible for your files and backup strategy. While we implement safeguards, you should keep original copies of important files before processing.</p>
                    </section>

                    <section>
                        <h2 className="text-2xl font-bold text-gray-900 mb-3">6. Limitation of Liability</h2>
                        <p>To the extent permitted by law, UnifyPDF is not liable for indirect, incidental, or consequential damages arising from use or inability to use the service.</p>
                    </section>

                    <section>
                        <h2 className="text-2xl font-bold text-gray-900 mb-3">7. Contact</h2>
                        <p>For terms-related questions, contact UnifyPDF via Instagram at @unifypdf.</p>
                    </section>
                </div>
            </div>
            <Footer />
        </main>
    );
}
