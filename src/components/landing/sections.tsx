"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import {
    Upload,
    Shield,
    Zap,
    Clock,
    Star,
    ArrowRight,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Sparkles,
    X,
    ExternalLink,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import {
    TESTIMONIALS,
    FAQ_ITEMS,
    PRICING_PLANS,
    CATEGORIES,
} from "@/lib/constants";
import { ToolCard } from "@/components/ui/tool-card";
import { usePublicToolCatalog } from "@/components/providers/public-tool-catalog-provider";

/* ───── Hero ───── */
export function HeroSection() {
    return (
        <section
            className="relative min-h-[90vh] flex items-center justify-center overflow-hidden pt-20"
        >

            {/* Animated background */}
            <div className="absolute inset-0">
                <div className="absolute inset-0 bg-gradient-to-b from-orange-50/30 via-white to-white" />
                <motion.div
                    className="absolute top-20 -left-20 w-[500px] h-[500px] rounded-full bg-brand-primary/5 blur-3xl"
                    animate={{ x: [0, 30, 0], y: [0, -20, 0] }}
                    transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
                />
                <motion.div
                    className="absolute bottom-20 -right-20 w-[400px] h-[400px] rounded-full bg-brand-secondary/10 blur-3xl"
                    animate={{ x: [0, -20, 0], y: [0, 30, 0] }}
                    transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
                />
            </div>

            {/* Grid pattern */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#8882_1px,transparent_1px),linear-gradient(to_bottom,#8882_1px,transparent_1px)] bg-[size:14px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />

            <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 text-center">
                {/* Badge */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-orange-50 border border-orange-100 text-brand-primary text-xs font-black uppercase tracking-wider mb-8"
                >
                    <Sparkles className="w-4 h-4" />
                    100% Free • No Sign-Up
                </motion.div>

                {/* Heading */}
                <motion.h1
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="text-4xl sm:text-5xl md:text-7xl font-extrabold tracking-tight mb-6"
                >
                    <span className="text-gray-900">Every PDF tool</span>
                    <br />
                    <span className="gradient-text">you'll ever need</span>
                </motion.h1>

                {/* Subheading */}
                <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="text-lg sm:text-xl text-gray-600 max-w-2xl mx-auto mb-10 text-balance"
                >
                    Merge, split, compress, convert, and edit your PDF files online. Free,
                    fast, and secure - no installation needed.
                </motion.p>

                {/* CTA Buttons */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12"
                >
                    <Link
                        href="/tools"
                        className="group px-8 py-4 text-base font-semibold text-white bg-[linear-gradient(to_right,#432371,#faae7b)] rounded-xl hover:shadow-xl hover:shadow-[#432371]/25 transition-all hover:-translate-y-0.5 flex items-center gap-2"
                    >
                        Explore All Tools
                        <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </Link>
                    <Link
                        href="#features"
                        className="px-8 py-4 text-base font-semibold text-gray-700 bg-white rounded-xl border border-gray-100 hover:border-orange-100 hover:shadow-lg transition-all hover:-translate-y-0.5"
                    >
                        How It Works
                    </Link>
                </motion.div>


                {/* Trust badges */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.8 }}
                    className="mt-12 flex flex-wrap items-center justify-center gap-6 text-sm text-gray-500"
                >
                    {[
                        { icon: Shield, label: "256-bit SSL Encryption" },
                        { icon: Clock, label: "Auto-delete in 30 minutes" },
                        { icon: Zap, label: "Lightning fast processing" },
                    ].map(({ icon: Icon, label }) => (
                        <div key={label} className="flex items-center gap-2">
                            <Icon className="w-4 h-4 text-brand-secondary" />
                            <span>{label}</span>
                        </div>
                    ))}
                </motion.div>
            </div>
        </section>
    );
}

/* ───── Feature Grid ───── */
export function FeatureGrid() {
    const [activeCategory, setActiveCategory] = useState("all");
    const { tools } = usePublicToolCatalog();

    const filteredTools =
        activeCategory === "all"
            ? tools
            : tools.filter((t) => t.category === activeCategory);

    return (
        <section id="features" className="py-24 bg-gray-50/50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="text-center mb-12"
                >
                    <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
                        All the PDF tools you need
                    </h2>
                    <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                        Powerful tools to handle every PDF task. No software to install - everything works right in your browser.
                    </p>
                </motion.div>

                <div className="flex flex-wrap items-center justify-center gap-2 mb-10">
                    {CATEGORIES.map((cat) => (
                        <button
                            key={cat.id}
                            onClick={() => setActiveCategory(cat.id)}
                            className={cn(
                                "px-4 py-2 rounded-xl text-sm font-medium transition-all",
                                activeCategory === cat.id
                                    ? "bg-brand-primary text-white shadow-lg shadow-brand-primary/25"
                                    : "bg-white text-gray-600 border border-gray-200 hover:border-orange-200"
                            )}
                        >
                            {cat.label}
                        </button>
                    ))}
                </div>

                {/* Tools Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {filteredTools.map((tool, i) => (
                        <ToolCard key={tool.id} tool={tool} index={i} />
                    ))}
                </div>
            </div>
        </section>
    );
}

/* ───── How It Works ───── */
export function HowItWorks() {
    const steps = [
        {
            step: "01",
            title: "Upload Your File",
            description: "Drag & drop or click to upload your PDF files. We support files up to 50MB on the free plan.",
            icon: Upload,
        },
        {
            step: "02",
            title: "Choose Your Tool",
            description: "Select from 17+ powerful PDF tools. Merge, split, compress, convert, and more.",
            icon: Sparkles,
        },
        {
            step: "03",
            title: "Download Result",
            description: "Get your processed file instantly. Files are auto-deleted after 30 minutes for your security.",
            icon: CheckCircle2,
        },
    ];

    return (
        <section className="py-24">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="text-center mb-16"
                >
                    <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
                        How it works
                    </h2>
                    <p className="text-lg text-gray-600">
                        Three simple steps to transform your PDFs
                    </p>
                </motion.div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
                    {steps.map((step, i) => (
                        <motion.div
                            key={step.step}
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: i * 0.15 }}
                            className="relative text-center group"
                        >
                            {/* Connector line */}
                            {i < steps.length - 1 && (
                                <div className="hidden md:block absolute top-16 left-[60%] w-[80%] h-[2px] bg-gradient-to-r from-primary-200 to-secondary-200" />
                            )}
                            <div className="relative z-10 inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-brand-primary to-brand-secondary shadow-xl shadow-brand-primary/20 mb-6 group-hover:scale-110 transition-transform duration-300">
                                <step.icon className="w-9 h-9 text-white" />
                            </div>
                            <span className="block text-5xl font-black text-gray-100 absolute top-0 left-1/2 -translate-x-1/2 -translate-y-4 select-none">
                                {step.step}
                            </span>
                            <h3 className="text-xl font-bold text-gray-900 mb-3">
                                {step.title}
                            </h3>
                            <p className="text-gray-600 leading-relaxed max-w-xs mx-auto">
                                {step.description}
                            </p>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}

/* ───── Testimonials ───── */
export function TestimonialsSection() {
    return (
        <section className="py-24 bg-gray-50/50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="text-center mb-12"
                >
                    <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
                        Loved by thousands
                    </h2>
                    <p className="text-lg text-gray-600">
                        See what our users have to say about UnifyPDF
                    </p>
                </motion.div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {TESTIMONIALS.map((t, i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: i * 0.1 }}
                            className="p-6 rounded-2xl bg-white border border-gray-200 hover:shadow-glass transition-shadow"
                        >
                            <div className="flex items-center gap-1 mb-4">
                                {Array.from({ length: t.rating }).map((_, j) => (
                                    <Star
                                        key={j}
                                        className="w-4 h-4 text-yellow-400 fill-yellow-400"
                                    />
                                ))}
                            </div>
                            <p className="text-sm text-gray-600 mb-4 leading-relaxed">
                                &ldquo;{t.content}&rdquo;
                            </p>
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center text-white font-bold text-sm">
                                    {t.name[0]}
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-gray-900">
                                        {t.name}
                                    </p>
                                    <p className="text-xs text-gray-500">
                                        {t.role}, {t.company}
                                    </p>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}

/* ───── Pricing ───── */
export function PricingSection() {
    const [plans, setPlans] = useState(PRICING_PLANS);
    const [customPlans, setCustomPlans] = useState<Array<{ id: string; name: string; priceLabel: string; description: string; features: string[] }>>([]);
    const [showBuyModal, setShowBuyModal] = useState(false);

    useEffect(() => {
        let mounted = true;
        const load = async () => {
            try {
                const res = await fetch("/api/public/pricing", { cache: "no-store" });
                if (!res.ok) return;
                const json = await res.json();
                if (!mounted) return;
                if (Array.isArray(json?.plans) && json.plans.length > 0) {
                    setPlans(json.plans);
                }
                if (Array.isArray(json?.customPlans)) {
                    setCustomPlans(json.customPlans);
                }
            } catch {
                // Keep static fallback content.
            }
        };
        load();
        return () => {
            mounted = false;
        };
    }, []);

    return (
        <>
        <section id="pricing" className="py-24">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="text-center mb-12"
                >
                    <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
                        Simple, transparent pricing
                    </h2>
                    <p className="text-lg text-gray-600">
                        Start free, upgrade when you need more power
                    </p>
                </motion.div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-3xl mx-auto">
                    {plans.map((plan, i) => (
                        <motion.div
                            key={plan.name}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: i * 0.15 }}
                            className={cn(
                                "relative p-8 rounded-2xl border transition-all",
                                plan.popular
                                    ? "bg-gradient-to-b from-primary-500 to-primary-600 border-primary-400 text-white shadow-2xl shadow-primary-500/25 scale-105"
                                    : "bg-white border-gray-200"
                            )}
                        >
                            {plan.popular && (
                                <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-accent-500 text-white text-xs font-bold rounded-full shadow-lg">
                                    MOST POPULAR
                                </div>
                            )}
                            <h3
                                className={cn(
                                    "text-xl font-bold mb-2",
                                    !plan.popular && "text-gray-900"
                                )}
                            >
                                {plan.name}
                            </h3>
                            <p
                                className={cn(
                                    "text-sm mb-6",
                                    plan.popular
                                        ? "text-white/80"
                                        : "text-gray-500"
                                )}
                            >
                                {plan.description}
                            </p>
                            <div className="flex items-baseline gap-1 mb-8">
                                <span className="text-4xl font-extrabold">{plan.price}</span>
                                <span
                                    className={cn(
                                        "text-sm",
                                        plan.popular
                                            ? "text-white/70"
                                            : "text-gray-500"
                                    )}
                                >
                                    {plan.period}
                                </span>
                            </div>
                            <ul className="space-y-3 mb-8">
                                {plan.features.map((feat) => (
                                    <li key={feat} className="flex items-center gap-3">
                                        <CheckCircle2
                                            className={cn(
                                                "w-5 h-5 flex-shrink-0",
                                                plan.popular ? "text-white" : "text-accent-500"
                                            )}
                                        />
                                        <span
                                            className={cn(
                                                "text-sm",
                                                plan.popular
                                                    ? "text-white/90"
                                                    : "text-gray-600"
                                            )}
                                        >
                                            {feat}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                            <button
                                onClick={() => {
                                    if (plan.popular) {
                                        setShowBuyModal(true);
                                        return;
                                    }
                                    window.location.href = "/auth/register";
                                }}
                                className={cn(
                                    "w-full py-3 rounded-xl font-semibold text-sm transition-all hover:-translate-y-0.5",
                                    plan.popular
                                        ? "bg-white text-brand-primary hover:shadow-lg"
                                        : "bg-brand-primary text-white hover:bg-[#5a2e91] hover:shadow-lg hover:shadow-brand-primary/25"
                                )}
                            >
                                {plan.cta}
                            </button>
                        </motion.div>
                    ))}
                </div>

                {customPlans.length > 0 && (
                    <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
                        {customPlans.map((plan) => (
                            <div key={plan.id} className="rounded-2xl border border-gray-200 bg-white p-6">
                                <h3 className="text-xl font-bold text-gray-900">{plan.name}</h3>
                                <p className="mt-2 text-3xl font-extrabold gradient-text">{plan.priceLabel}</p>
                                <p className="mt-2 text-sm text-gray-600">{plan.description}</p>
                                <ul className="mt-4 space-y-2">
                                    {plan.features.map((feat) => (
                                        <li key={feat} className="text-sm text-gray-700 flex items-center gap-2">
                                            <CheckCircle2 className="w-4 h-4 text-accent-500" />
                                            {feat}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </section>
        <AnimatePresence>
            {showBuyModal && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[120] grid place-items-center bg-slate-900/45 p-4"
                >
                    <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.98 }}
                        className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
                    >
                        <div className="mb-4 flex items-start justify-between">
                            <div>
                                <p className="text-xs font-black uppercase tracking-[0.14em] text-brand-primary">UnifyPDF Pro</p>
                                <h3 className="mt-1 text-xl font-bold text-slate-900">Buy Pro Plan</h3>
                            </div>
                            <button
                                onClick={() => setShowBuyModal(false)}
                                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
                                aria-label="Close"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <p className="text-sm leading-6 text-slate-600">
                            To purchase Premium, contact us on Instagram. We will activate your Pro access quickly.
                        </p>

                        <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                            <p className="text-xs text-slate-500">Instagram</p>
                            <p className="text-base font-semibold text-slate-900">@unifypdf</p>
                        </div>

                        <div className="mt-5 flex items-center gap-2">
                            <a
                                href="https://instagram.com/unifypdf"
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[linear-gradient(to_right,#432371,#faae7b)] px-4 py-2.5 text-sm font-semibold text-white"
                            >
                                Contact on Instagram
                                <ExternalLink className="h-4 w-4" />
                            </a>
                            <button
                                onClick={() => setShowBuyModal(false)}
                                className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700"
                            >
                                Cancel
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
        </>
    );
}

/* ───── FAQ ───── */
export function FAQSection() {
    const [openIndex, setOpenIndex] = useState<number | null>(null);

    return (
        <section className="py-24 bg-gray-50/50">
            <div className="max-w-3xl mx-auto px-4 sm:px-6">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="text-center mb-12"
                >
                    <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
                        Frequently asked questions
                    </h2>
                </motion.div>

                <div className="space-y-3">
                    {FAQ_ITEMS.map((item, i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 10 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: i * 0.05 }}
                            className="rounded-2xl bg-white border border-gray-200 overflow-hidden"
                        >
                            <button
                                onClick={() => setOpenIndex(openIndex === i ? null : i)}
                                className="w-full flex items-center justify-between p-5 text-left"
                            >
                                <span className="text-sm font-semibold text-gray-900 pr-4">
                                    {item.question}
                                </span>
                                {openIndex === i ? (
                                    <ChevronUp className="w-5 h-5 text-gray-400 flex-shrink-0" />
                                ) : (
                                    <ChevronDown className="w-5 h-5 text-gray-400 flex-shrink-0" />
                                )}
                            </button>
                            <AnimatePresence>
                                {openIndex === i && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: "auto", opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        transition={{ duration: 0.2 }}
                                        className="overflow-hidden"
                                    >
                                        <p className="px-5 pb-5 text-sm text-gray-600 leading-relaxed">
                                            {item.answer}
                                        </p>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}

/* ───── CTA ───── */
export function CTASection() {
    return (
        <section className="py-24">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                <motion.article
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="rounded-3xl border border-slate-200 bg-white p-8 sm:p-10 lg:p-12 shadow-sm"
                >
                    <div className="mb-8">
                        <span className="inline-flex items-center rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-[11px] font-black uppercase tracking-[0.12em] text-brand-primary">
                            About UnifyPDF
                        </span>
                        <h2 className="mt-4 text-3xl font-bold text-slate-900 sm:text-4xl">
                            A modern PDF toolkit built for real workflows
                        </h2>
                        <p className="mt-4 max-w-3xl text-base leading-7 text-slate-600 sm:text-lg">
                            UnifyPDF is built for people who work with documents every day. Instead of jumping across
                            multiple websites, you get one clean platform for merge, split, compress, convert, sign,
                            and security actions with fast processing and predictable output.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                            <h3 className="text-lg font-bold text-slate-900">Core PDF Tasks</h3>
                            <p className="mt-2 text-sm leading-6 text-slate-600">
                                Merge files, split pages, rotate orientation, organize documents, and add page numbers
                                without switching tools or sacrificing usability.
                            </p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                            <h3 className="text-lg font-bold text-slate-900">Conversion Stack</h3>
                            <p className="mt-2 text-sm leading-6 text-slate-600">
                                Convert between PDF, Word, Excel, PowerPoint, and images with practical quality
                                controls for business docs, reports, and day-to-day collaboration.
                            </p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                            <h3 className="text-lg font-bold text-slate-900">Security First</h3>
                            <p className="mt-2 text-sm leading-6 text-slate-600">
                                Protect and unlock PDFs, process over encrypted channels, and rely on short-lived
                                retention windows to keep document risk under control.
                            </p>
                        </div>
                    </div>

                    <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5">
                        <h3 className="text-lg font-bold text-slate-900">Why teams use UnifyPDF</h3>
                        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-600">
                            <li>Simple no-signup workflow for quick tasks.</li>
                            <li>Modern interface that stays consistent across tools.</li>
                            <li>Fast processing with clean output and no forced branding.</li>
                            <li>Built for students, businesses, legal teams, and HR operations.</li>
                        </ul>
                    </div>

                    <div className="mt-8 flex flex-wrap items-center gap-3">
                        <Link
                            href="/tools"
                            className="rounded-xl bg-[linear-gradient(to_right,#432371,#faae7b)] px-6 py-3 text-sm font-semibold text-white hover:shadow-lg transition-all"
                        >
                            Explore All Tools
                        </Link>
                        <Link
                            href="/blog"
                            className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:border-slate-400 transition-all"
                        >
                            Read PDF Guides
                        </Link>
                    </div>
                </motion.article>
            </div>
        </section>
    );
}

import { AnimatePresence } from "framer-motion";
