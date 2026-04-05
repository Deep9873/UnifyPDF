"use client";

import Link from "next/link";
import Image from "next/image";
import { Instagram, Heart } from "lucide-react";
import { APP_NAME } from "@/lib/constants";
import siteLogo from "@/app/logo.png";
import { usePublicToolCatalog } from "@/components/providers/public-tool-catalog-provider";

export function Footer() {
    const { tools } = usePublicToolCatalog();
    const footerLinks = {
        tools: tools.slice(0, 6).map((t) => ({ label: t.name, href: t.href })),
        company: [
            { label: "About Us", href: "/about" },
            { label: "Pricing", href: "/pricing" },
            { label: "Blog", href: "/blog" },
            { label: "Careers", href: "/careers" },
            { label: "Contact", href: "/contact" },
        ],
        legal: [
            { label: "Privacy Policy", href: "/privacy" },
            { label: "Terms of Service", href: "/terms" },
            { label: "Cookie Policy", href: "/cookie-policy" },
        ],
        support: [
            { label: "Help Center", href: "/help-center" },
            { label: "Status", href: "/status" },
            { label: "Contact", href: "/contact" },
        ],
    };

    return (
        <footer className="bg-gray-50 border-t border-gray-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
                <div className="grid grid-cols-2 md:grid-cols-5 gap-8 lg:gap-12">
                    {/* Brand */}
                    <div className="col-span-2 md:col-span-1">
                        <Link href="/" className="flex items-center gap-2 mb-4">
                            <Image
                                src={siteLogo}
                                alt={`${APP_NAME} logo`}
                                width={36}
                                height={36}
                                className="w-9 h-9 rounded-xl object-cover"
                            />
                            <span className="text-lg font-bold gradient-text">{APP_NAME}</span>
                        </Link>
                        <p className="text-sm text-gray-500 mb-6">
                            All-in-one PDF toolkit for modern teams. Fast, secure, and free.
                        </p>
                        <div className="flex items-center gap-3">
                            <a
                                href="https://instagram.com/unifypdf"
                                target="_blank"
                                rel="noreferrer"
                                className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center text-gray-500 hover:text-brand-primary hover:bg-orange-50 transition-colors"
                                aria-label="UnifyPDF Instagram"
                            >
                                <Instagram className="w-4 h-4" />
                            </a>
                        </div>
                    </div>

                    {/* Links */}
                    {Object.entries(footerLinks).map(([category, links]) => (
                        <div key={category}>
                            <h4 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-4">
                                {category}
                            </h4>
                            <ul className="space-y-3">
                                {links.map((link) => (
                                    <li key={link.label}>
                                        <Link
                                            href={link.href}
                                            className="text-sm text-gray-500 hover:text-brand-primary transition-colors"
                                        >
                                            {link.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>

                {/* Bottom */}
                <div className="mt-12 pt-8 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <p className="text-sm text-gray-500">
                        (c) {new Date().getFullYear()} {APP_NAME}. All rights reserved.
                    </p>
                    <div className="flex items-center gap-4">
                        <Link href="/sitemap.xml" className="text-sm font-semibold text-gray-600 hover:text-brand-primary">
                            Sitemap
                        </Link>
                        <p className="text-sm text-gray-500 flex items-center gap-1">
                            Made with <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500" /> for productivity
                        </p>
                    </div>
                </div>
            </div>
        </footer>
    );
}
