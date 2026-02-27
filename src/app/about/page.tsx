import type { Metadata } from "next";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Shield, Zap, Globe, Heart } from "lucide-react";
import { buildMetadataWithOverrides } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
    return buildMetadataWithOverrides({
        title: "About UnifyPDF - Fast, Secure Online PDF Tools Platform",
        description: "Learn about UnifyPDF mission, security model, product philosophy, and how we build high-performance online PDF tools for modern teams.",
        path: "/about",
    });
}

const values = [
    {
        icon: Shield,
        title: "Privacy First",
        description: "Your files are automatically deleted after 30 minutes. We never access, store, or share your documents.",
    },
    {
        icon: Zap,
        title: "Lightning Fast",
        description: "Optimized processing engines deliver results in seconds, not minutes. Built for speed.",
    },
    {
        icon: Globe,
        title: "Accessible to All",
        description: "Free tools available to everyone, everywhere. No sign-up required for basic operations.",
    },
    {
        icon: Heart,
        title: "User-Centric",
        description: "Designed with real user needs in mind. Clean, intuitive interface with no learning curve.",
    },
];

export default function AboutPage() {
    return (
        <main className="min-h-screen">
            <Navbar />
            <div className="pt-24 pb-16">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-16">
                        <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-4">
                            About <span className="gradient-text">UnifyPDF</span>
                        </h1>
                        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                            UnifyPDF is an online PDF tools platform built for fast workflows like merge PDF, split PDF,
                            compress PDF, convert PDF, redact PDF, and edit PDF with security-first defaults.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-16">
                        {values.map((v) => (
                            <div
                                key={v.title}
                                className="p-6 rounded-2xl bg-white border border-gray-200 shadow-sm"
                            >
                                <div className="w-12 h-12 rounded-xl bg-primary-50 flex items-center justify-center mb-4">
                                    <v.icon className="w-6 h-6 text-primary-500" />
                                </div>
                                <h3 className="text-lg font-bold text-gray-900 mb-2">{v.title}</h3>
                                <p className="text-sm text-gray-600 leading-relaxed">{v.description}</p>
                            </div>
                        ))}
                    </div>

                    <div className="text-center p-8 sm:p-12 rounded-2xl bg-gradient-to-br from-primary-50 to-secondary-50 border border-primary-100">
                        <h2 className="text-2xl font-bold text-gray-900 mb-4">
                            Built for the modern web
                        </h2>
                        <p className="text-gray-600 max-w-xl mx-auto">
                            UnifyPDF processes files directly in your browser whenever possible, minimizing server
                            round-trips and keeping your data private. For complex operations, our secure server-side
                            processing ensures reliability and speed.
                        </p>
                    </div>

                    <article className="mt-10 rounded-2xl border border-gray-200 bg-white p-8">
                        <h2 className="text-2xl font-bold text-gray-900">What Makes UnifyPDF Different</h2>
                        <p className="mt-3 text-sm leading-7 text-gray-700">
                            We focus on practical output quality, predictable tool behavior, and clean user experience.
                            Instead of bloated flows, each tool is optimized for a clear task: PDF compressor with target size control,
                            PDF converter flows for office formats, and security-focused actions such as protect PDF and redact PDF.
                        </p>
                        <p className="mt-3 text-sm leading-7 text-gray-700">
                            Our roadmap prioritizes speed, stability, and trust. That means strong defaults, transparent controls,
                            and infrastructure patterns that can scale from individual users to teams managing heavy document volume.
                        </p>
                    </article>
                </div>
            </div>
            <Footer />
        </main>
    );
}
