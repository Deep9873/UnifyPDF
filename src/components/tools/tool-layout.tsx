"use client";

import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { cn } from "@/lib/utils";
import { ArrowLeft, FileText, CheckCircle2, AlertTriangle } from "lucide-react";
import Link from "next/link";
import { useFileStore } from "@/lib/store";
import { usePathname } from "next/navigation";
import { DEFAULT_TOOL_SEO, TOOL_CLIENT_SEO } from "@/lib/seo/tool-client-seo";
import { getToolGuide } from "@/lib/tool-guides";

interface ToolLayoutProps {
    title: string;
    description: string;
    icon: any;
    color: string;
    bgColor: string;
    children: ReactNode;
}

export function ToolLayout({
    title,
    description,
    icon: Icon,
    color,
    bgColor,
    children,
}: ToolLayoutProps) {
    const { files, activeIndex, clearFiles } = useFileStore();
    const pathname = usePathname();
    const [isEnabled, setIsEnabled] = useState(true);

    const toolKey = useMemo(() => {
        const parts = pathname.split("/").filter(Boolean);
        const toolIndex = parts.findIndex((p) => p === "tools");
        return toolIndex >= 0 ? parts[toolIndex + 1] || "" : "";
    }, [pathname]);

    const activeFileResetKey = useMemo(() => {
        const activeFile = files[activeIndex];
        if (!activeFile) return "no-file";
        return `${activeFile.id}-${activeIndex}-${files.length}`;
    }, [files, activeIndex]);

    const guide = useMemo(() => getToolGuide(toolKey), [toolKey]);
    const seo = useMemo(() => TOOL_CLIENT_SEO[toolKey] || DEFAULT_TOOL_SEO, [toolKey]);
    const topKeywords = useMemo(() => (seo.keywords || []).slice(0, 18), [seo]);
    const primarySearchTerm = topKeywords[0] || title.toLowerCase();
    const secondarySearchTerm = topKeywords[1] || `${title.toLowerCase()} online`;
    const previousToolKeyRef = useRef<string | null>(null);

    useEffect(() => {
        if (!toolKey) return;
        if (previousToolKeyRef.current === null) {
            previousToolKeyRef.current = toolKey;
            return;
        }
        if (previousToolKeyRef.current !== toolKey) {
            clearFiles();
            previousToolKeyRef.current = toolKey;
        }
    }, [toolKey, clearFiles]);

    useEffect(() => {
        let mounted = true;
        const run = async () => {
            if (!toolKey) return;
            try {
                const res = await fetch(`/api/public/tool-settings?toolKey=${toolKey}`, {
                    cache: "no-store",
                });
                if (!res.ok) return;
                const data = await res.json();
                if (mounted) setIsEnabled(data?.enabled !== false);
            } catch {
                // Ignore runtime fetch issues and keep defaults.
            }
        };
        run();
        return () => {
            mounted = false;
        };
    }, [toolKey]);

    useEffect(() => {
        const absoluteUrl =
            typeof window !== "undefined"
                ? `${window.location.origin}${pathname || ""}`
                : pathname || "";
        document.title = seo.title || `${title} - UnifyPDF`;

        const upsertMetaName = (name: string, content: string) => {
            if (!content) return;
            let tag = document.head.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
            if (!tag) {
                tag = document.createElement("meta");
                tag.setAttribute("name", name);
                document.head.appendChild(tag);
            }
            tag.setAttribute("content", content);
        };

        const upsertMetaProperty = (property: string, content: string) => {
            if (!content) return;
            let tag = document.head.querySelector(`meta[property="${property}"]`) as HTMLMetaElement | null;
            if (!tag) {
                tag = document.createElement("meta");
                tag.setAttribute("property", property);
                document.head.appendChild(tag);
            }
            tag.setAttribute("content", content);
        };

        const upsertLink = (rel: string, href: string) => {
            if (!href) return;
            let tag = document.head.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
            if (!tag) {
                tag = document.createElement("link");
                tag.setAttribute("rel", rel);
                document.head.appendChild(tag);
            }
            tag.setAttribute("href", href);
        };

        upsertMetaName("description", seo.description);
        upsertMetaName("keywords", seo.keywords.join(", "));
        upsertMetaName("robots", "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1");
        upsertMetaProperty("og:title", seo.title);
        upsertMetaProperty("og:description", seo.description);
        upsertMetaProperty("og:type", "website");
        upsertMetaProperty("og:url", absoluteUrl);
        upsertMetaName("twitter:card", "summary_large_image");
        upsertMetaName("twitter:title", seo.title);
        upsertMetaName("twitter:description", seo.description);
        upsertLink("canonical", absoluteUrl);
    }, [seo, title, pathname]);

    return (
        <main className="min-h-screen bg-gray-50/50">
            <Navbar />
            <div className="pb-14 pt-20 sm:pb-16 sm:pt-24">
                <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                    {/* Back link */}
                    <Link
                        href="/tools"
                        className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-primary-500 transition-colors mb-8"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        All Tools
                    </Link>

                    {/* Header */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mb-8 text-center sm:mb-10"
                    >
                        <div
                            className={cn(
                            "mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl sm:h-16 sm:w-16",
                            bgColor
                        )}
                        >
                            <Icon className={cn("w-8 h-8", color)} />
                        </div>
                        <h1 className="mb-3 text-3xl font-bold text-gray-900 sm:text-4xl">
                            {title}
                        </h1>
                        <p className="mx-auto max-w-xl text-base text-gray-600 sm:text-lg">
                            {description}
                        </p>
                    </motion.div>

                    {/* Content */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="rounded-2xl border border-gray-200 bg-white p-4 shadow-soft sm:p-8"
                    >
                        {/* File Selector if multiple files exist */}
                        {files.length > 1 && (
                            <div className="mb-8 p-5 rounded-2xl bg-gray-50/50 border border-gray-100">
                                <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mb-4 text-center">Select file to process</label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {files.map((f, idx) => {
                                        const isSelected = activeIndex === idx;
                                        return (
                                            <div
                                                key={f.id}
                                                onClick={() => useFileStore.getState().setActiveIndex(idx)}
                                                className={cn(
                                                    "flex items-center justify-between p-3.5 rounded-xl border-2 transition-all cursor-pointer group",
                                                    isSelected
                                                        ? "bg-white border-primary-500 shadow-md"
                                                        : "bg-white/40 border-transparent hover:border-gray-200"
                                                )}
                                            >
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <div className={cn(
                                                        "w-8 h-8 rounded-lg flex items-center justify-center transition-colors",
                                                        isSelected ? "bg-primary-500 text-white" : "bg-gray-100 text-gray-400 group-hover:bg-primary-100 group-hover:text-primary-500"
                                                    )}>
                                                        <FileText className="w-4 h-4" />
                                                    </div>
                                                    <span className={cn("break-all text-xs font-bold", isSelected ? "text-gray-900" : "text-gray-500")}>
                                                        {f.name}
                                                    </span>
                                                </div>
                                                {isSelected && <CheckCircle2 className="w-4 h-4 text-primary-500" />}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {files.length === 1 && (
                            <div className="mb-8 flex items-center gap-3 px-4 py-2 rounded-2xl bg-primary-500/5 border border-primary-100 w-fit mx-auto sm:mx-0">
                                <div className="w-8 h-8 rounded-lg bg-primary-500/20 flex items-center justify-center">
                                    <FileText className="w-4 h-4 text-primary-600" />
                                </div>
                                <div>
                                    <span className="text-[10px] uppercase font-black tracking-widest text-primary-400 block mb-0.5">Selected Document</span>
                                    <span className="block max-w-[260px] break-all text-xs font-bold text-gray-900">
                                        {files[0].name}
                                    </span>
                                </div>
                            </div>
                        )}

                        {!isEnabled && (
                            <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-800">
                                <div className="flex items-start gap-3">
                                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                                    <div>
                                        <p className="text-sm font-semibold">This tool is temporarily disabled.</p>
                                        <p className="mt-1 text-xs">
                                            The admin has disabled this feature. Please check back later.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {isEnabled ? <div key={activeFileResetKey}>{children}</div> : null}

                        {isEnabled && (
                            <section className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:mt-10 sm:p-6">
                                <h2 className="text-xl font-bold text-slate-900">{title}: How It Works</h2>
                                <p className="mt-3 text-sm leading-6 text-slate-700">
                                    {guide.overview}
                                </p>
                                <p className="mt-3 text-sm leading-6 text-slate-700">
                                    {guide.details}
                                </p>
                                <p className="mt-3 text-sm leading-6 text-slate-700">
                                    {guide.reliability}
                                </p>
                                <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm text-slate-700">
                                    {guide.steps.map((step) => (
                                        <li key={step}>{step}</li>
                                    ))}
                                </ol>
                                <div className="mt-5 flex flex-wrap gap-2">
                                    <Link href="/blog/how-to-merge-pdf" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700">
                                        Read Blog: Merge PDF
                                    </Link>
                                    <Link href="/blog/how-to-compress-pdf" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700">
                                        Read Blog: Compress PDF
                                    </Link>
                                    <Link href="/blog/pdf-tools-comparison" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700">
                                        Read Blog: Tool Comparison
                                    </Link>
                                </div>
                            </section>
                        )}

                        {isEnabled && (
                            <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
                                <h2 className="text-xl font-bold text-slate-900">
                                    {title}: Popular Search Terms and Complete Guide
                                </h2>
                                <h3 className="mt-4 text-lg font-semibold text-slate-900">
                                    {primarySearchTerm} Online Free - Fast and Secure
                                </h3>
                                <p className="mt-2 text-sm leading-6 text-slate-700">
                                    This tool is optimized for users searching for terms like "{primarySearchTerm}" and "{secondarySearchTerm}".
                                    UnifyPDF focuses on clean output, practical controls, and stable processing performance for real workflows.
                                </p>
                                <h3 className="mt-4 text-lg font-semibold text-slate-900">
                                    Best Alternative to iLovePDF, Smallpdf, and Adobe Acrobat Online
                                </h3>
                                <p className="mt-2 text-sm leading-6 text-slate-700">
                                    If you need a faster and simpler {title.toLowerCase()} workflow with fewer restrictions,
                                    this page provides an efficient no-friction experience suitable for business, legal, HR, and student use cases.
                                </p>
                                <h3 className="mt-4 text-lg font-semibold text-slate-900">
                                    {title} Without Watermark: Step-by-Step Results
                                </h3>
                                <p className="mt-2 text-sm leading-6 text-slate-700">
                                    Upload your file, configure options, and process in one flow. For best results, use high-quality input files
                                    and review output before sharing. This approach improves reliability across repeated document operations.
                                </p>
                                <div className="mt-5 flex flex-wrap gap-2">
                                    {topKeywords.map((keyword) => (
                                        <span
                                            key={keyword}
                                            className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-700"
                                        >
                                            {keyword}
                                        </span>
                                    ))}
                                </div>
                            </section>
                        )}
                    </motion.div>
                </div>
            </div>
            <Footer />
        </main>
    );
}
