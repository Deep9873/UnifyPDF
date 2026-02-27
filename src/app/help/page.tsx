"use client";

import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Search, BookOpen, MessageCircle, Bug } from "lucide-react";
import Link from "next/link";

export default function HelpPage() {
    const categories = [
        { icon: BookOpen, title: "Guides", desc: "Learn how to use our tools effectively." },
        { icon: MessageCircle, title: "FAQs", desc: "Common questions answered by our team." },
        { icon: Bug, title: "Report a Bug", desc: "Found an issue? Let us know." },
    ];

    return (
        <main className="min-h-screen">
            <Navbar />
            <div className="pt-32 pb-20 px-4 max-w-5xl mx-auto">
                <div className="text-center mb-16">
                    <h1 className="text-4xl sm:text-5xl font-black mb-4">How can we <span className="gradient-text">help?</span></h1>
                    <p className="text-lg text-gray-600 mb-8">Search our documentation or browse categories below.</p>

                    <div className="relative max-w-2xl mx-auto">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                        <input
                            type="text"
                            placeholder="Search for help..."
                            className="w-full pl-12 pr-4 py-4 rounded-2xl border border-gray-200 bg-white shadow-soft outline-none focus:ring-2 focus:ring-primary-500"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
                    {categories.map((c) => (
                        <div key={c.title} className="p-8 rounded-2xl border border-gray-100 bg-white hover:shadow-glass transition-all group cursor-pointer">
                            <div className="w-12 h-12 rounded-xl bg-primary-50 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                                <c.icon className="w-6 h-6 text-primary-500" />
                            </div>
                            <h3 className="text-xl font-bold mb-2">{c.title}</h3>
                            <p className="text-sm text-gray-500">{c.desc}</p>
                        </div>
                    ))}
                </div>

                <div className="rounded-3xl bg-gradient-to-br from-primary-500 to-primary-600 p-8 sm:p-12 text-white text-center">
                    <h2 className="text-2xl font-bold mb-4">Still need assistance?</h2>
                    <p className="text-white/80 mb-8 max-w-xl mx-auto">For technical or billing help, message us on Instagram and we will guide you quickly.</p>
                    <Link
                        href="https://instagram.com/unifypdf"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex px-8 py-4 bg-white text-primary-600 font-bold rounded-xl hover:shadow-lg transition-all"
                    >
                        Contact on Instagram
                    </Link>
                </div>
            </div>
            <Footer />
        </main>
    );
}
