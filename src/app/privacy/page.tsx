import type { Metadata } from "next";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { buildMetadataWithOverrides } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
    return buildMetadataWithOverrides({
        title: "Privacy Policy - UnifyPDF PDF Tools",
        description: "Privacy policy for UnifyPDF covering file handling, account data, security controls, retention, and your data rights.",
        path: "/privacy",
    });
}

export default function PrivacyPage() {
    return (
        <main className="min-h-screen">
            <Navbar />
            <div className="pt-32 pb-20 px-4 max-w-4xl mx-auto">
                <h1 className="text-4xl font-black mb-8">Privacy <span className="gradient-text">Policy</span></h1>

                <div className="prose prose-slate max-w-none space-y-6 text-gray-600">
                    <section>
                        <h2 className="text-2xl font-bold text-gray-900 mb-3">1. Scope</h2>
                        <p>This Privacy Policy explains how UnifyPDF handles account information, uploaded files, usage logs, and security events when you use our online PDF tools.</p>
                    </section>

                    <section>
                        <h2 className="text-2xl font-bold text-gray-900 mb-3">2. File Processing and Retention</h2>
                        <p>Uploaded files are processed for requested operations such as merge PDF, split PDF, compress PDF, convert PDF, redact PDF, and edit PDF. Files are temporary and are automatically removed by scheduled cleanup. We do not store files as a long-term document repository.</p>
                    </section>

                    <section>
                        <h2 className="text-2xl font-bold text-gray-900 mb-3">3. Account and Subscription Data</h2>
                        <p>For registered users, we store account details such as name, email, authentication provider, plan type, and subscription timeline. Payment handling is processed through configured payment providers and related transaction references may be stored for audit and billing support.</p>
                    </section>

                    <section>
                        <h2 className="text-2xl font-bold text-gray-900 mb-3">4. Security and Access Controls</h2>
                        <p>We use encrypted transport, session validation, role-based access controls for admin actions, audit logging, and abuse prevention controls such as rate limits and request validation. No system can guarantee absolute security, but we apply layered controls to reduce risk.</p>
                    </section>

                    <section>
                        <h2 className="text-2xl font-bold text-gray-900 mb-3">5. Analytics and Operational Logs</h2>
                        <p>We may store operational metrics such as tool usage counts, error rates, and processing events to improve product stability, speed, and quality. These logs are used for platform operations, troubleshooting, and planning.</p>
                    </section>

                    <section>
                        <h2 className="text-2xl font-bold text-gray-900 mb-3">6. Cookies</h2>
                        <p>Cookies are used for login sessions, security protections, and product experience preferences. For details, see our Cookie Policy page.</p>
                    </section>

                    <section>
                        <h2 className="text-2xl font-bold text-gray-900 mb-3">7. Your Choices</h2>
                        <p>You may request account updates or deletion where applicable. For privacy-related questions, contact UnifyPDF via Instagram at @unifypdf.</p>
                    </section>
                </div>
            </div>
            <Footer />
        </main>
    );
}
