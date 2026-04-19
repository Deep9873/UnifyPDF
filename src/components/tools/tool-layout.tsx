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
import { getToolGuide } from "@/lib/tool-guides";
import { getCanonicalToolRouteByToolId, resolveToolIdFromPathname } from "@/lib/tool-registry";
import { getLocalProcessingCopy } from "@/lib/local-processing";

interface ToolLayoutProps {
  title: string;
  description: string;
  icon: any;
  color: string;
  bgColor: string;
  children: ReactNode;
}

function buildAiSummary(title: string, description: string, guide: ReturnType<typeof getToolGuide>) {
  return {
    what: `${title} helps you ${description.charAt(0).toLowerCase()}${description.slice(1)}.`,
    who: `Best for students, operations teams, finance, HR, legal, and anyone who needs a quick browser-based PDF workflow without desktop setup.`,
    why: guide.reliability,
  };
}

const DEFAULT_RELATED_LINKS = [
  { href: "/blog/how-to-merge-pdf", label: "How to Merge PDF Online Free Without Losing Quality" },
  { href: "/blog/how-to-compress-pdf", label: "How to Compress PDF Under 1MB Without Losing Quality" },
  { href: "/blog/how-to-convert-pdf-to-word", label: "How to Convert PDF to Word Without Formatting Issues" },
  { href: "/best-free-pdf-tools-in-2026", label: "Best Free PDF Tools in 2026" },
];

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

  const toolKey = useMemo(() => resolveToolIdFromPathname(pathname || ""), [pathname]);

  const activeFileResetKey = useMemo(() => {
    const activeFile = files[activeIndex];
    if (!activeFile) return "no-file";
    return `${activeFile.id}-${activeIndex}-${files.length}`;
  }, [files, activeIndex]);

  const guide = useMemo(() => getToolGuide(toolKey || ""), [toolKey]);
  const localProcessing = useMemo(() => getLocalProcessingCopy(toolKey), [toolKey]);
  const summary = useMemo(() => buildAiSummary(title, description, guide), [title, description, guide]);
  const canonicalHref = useMemo(() => {
    if (!toolKey) return pathname || "/tools";
    return getCanonicalToolRouteByToolId(toolKey)
      ? `/${getCanonicalToolRouteByToolId(toolKey)!.canonicalSlug}`
      : pathname || "/tools";
  }, [toolKey, pathname]);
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

  return (
    <main className="min-h-screen bg-gray-50/50">
      <Navbar />
      <div className="pb-14 pt-20 sm:pb-16 sm:pt-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/tools"
            className="mb-8 inline-flex items-center gap-2 text-sm text-gray-500 transition-colors hover:text-primary-500"
          >
            <ArrowLeft className="h-4 w-4" />
            All Tools
          </Link>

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
              <Icon className={cn("h-8 w-8", color)} />
            </div>
            <h1 className="mb-3 text-3xl font-bold text-gray-900 sm:text-4xl">{title}</h1>
            <p className="mx-auto max-w-xl text-base text-gray-600 sm:text-lg">{description}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="rounded-2xl border border-gray-200 bg-white p-4 shadow-soft sm:p-8"
          >
            {localProcessing ? (
              <section className="mb-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:p-6">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="rounded-full border border-emerald-300 bg-white px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] text-emerald-700">
                    {localProcessing.badge}
                  </span>
                </div>
                <h2 className="mt-3 text-xl font-bold text-emerald-900">{localProcessing.title}</h2>
                <p className="mt-3 text-sm leading-6 text-emerald-900/90">{localProcessing.body}</p>
                <p className="mt-2 text-sm leading-6 text-emerald-900/80">{localProcessing.note}</p>
              </section>
            ) : null}

            {files.length > 1 && (
              <div className="mb-8 rounded-2xl border border-gray-100 bg-gray-50/50 p-5">
                <label className="mb-4 block text-center text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Select file to process</label>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {files.map((f, idx) => {
                    const isSelected = activeIndex === idx;
                    return (
                      <div
                        key={f.id}
                        onClick={() => useFileStore.getState().setActiveIndex(idx)}
                        className={cn(
                          "group flex cursor-pointer items-center justify-between rounded-xl border-2 p-3.5 transition-all",
                          isSelected
                            ? "border-primary-500 bg-white shadow-md"
                            : "border-transparent bg-white/40 hover:border-gray-200"
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            className={cn(
                              "flex h-8 w-8 items-center justify-center rounded-lg transition-colors",
                              isSelected
                                ? "bg-primary-500 text-white"
                                : "bg-gray-100 text-gray-400 group-hover:bg-primary-100 group-hover:text-primary-500"
                            )}
                          >
                            <FileText className="h-4 w-4" />
                          </div>
                          <span className={cn("break-all text-xs font-bold", isSelected ? "text-gray-900" : "text-gray-500")}>
                            {f.name}
                          </span>
                        </div>
                        {isSelected && <CheckCircle2 className="h-4 w-4 text-primary-500" />}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {files.length === 1 && (
              <div className="mx-auto mb-8 flex w-fit items-center gap-3 rounded-2xl border border-primary-100 bg-primary-500/5 px-4 py-2 sm:mx-0">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-500/20">
                  <FileText className="h-4 w-4 text-primary-600" />
                </div>
                <div>
                  <span className="mb-0.5 block text-[10px] font-black uppercase tracking-widest text-primary-400">Selected Document</span>
                  <span className="block max-w-[260px] break-all text-xs font-bold text-gray-900">{files[0].name}</span>
                </div>
              </div>
            )}

            {!isEnabled && (
              <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-800">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold">This tool is temporarily disabled.</p>
                    <p className="mt-1 text-xs">The admin has disabled this feature. Please check back later.</p>
                  </div>
                </div>
              </div>
            )}

            {isEnabled ? <div key={activeFileResetKey}>{children}</div> : null}

            {isEnabled && (
              <section className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:mt-10 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.24em] text-slate-400">AI Summary</p>
                    <h2 className="mt-2 text-xl font-bold text-slate-900">What this page does and when to use it</h2>
                  </div>
                  <Link href={canonicalHref} className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700">
                    Canonical URL
                  </Link>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl bg-white p-4 shadow-sm">
                    <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">What it does</p>
                    <p className="mt-2 text-sm leading-6 text-slate-700">{summary.what}</p>
                  </div>
                  <div className="rounded-2xl bg-white p-4 shadow-sm">
                    <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">Who it is for</p>
                    <p className="mt-2 text-sm leading-6 text-slate-700">{summary.who}</p>
                  </div>
                  <div className="rounded-2xl bg-white p-4 shadow-sm">
                    <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">Why it is useful</p>
                    <p className="mt-2 text-sm leading-6 text-slate-700">{summary.why}</p>
                  </div>
                </div>
              </section>
            )}

            {isEnabled && (
              <section className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:mt-10 sm:p-6">
                <h2 className="text-xl font-bold text-slate-900">{title}: How it works</h2>
                <p className="mt-3 text-sm leading-6 text-slate-700">{guide.overview}</p>
                <p className="mt-3 text-sm leading-6 text-slate-700">{guide.details}</p>
                <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm text-slate-700">
                  {guide.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </section>
            )}

            {isEnabled && (
              <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
                <h2 className="text-xl font-bold text-slate-900">Practical notes before you export</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">Best fit</p>
                    <p className="mt-2 text-sm leading-6 text-slate-700">{summary.who}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">What to check</p>
                    <p className="mt-2 text-sm leading-6 text-slate-700">{guide.reliability}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-black uppercase tracking-[0.18em] text-slate-400">Workflow model</p>
                    <p className="mt-2 text-sm leading-6 text-slate-700">
                      {localProcessing
                        ? localProcessing.note
                        : "This workflow may use backend processing when the task needs heavier conversion, OCR, media handling, or export logic that cannot run cleanly in the browser alone."}
                    </p>
                  </div>
                </div>
              </section>
            )}

            {isEnabled && (
              <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
                <h2 className="text-xl font-bold text-slate-900">Related guides and comparisons</h2>
                <p className="mt-2 text-sm leading-6 text-slate-700">
                  Use these supporting pages to understand the workflow, compare alternatives, and pick the cleanest PDF path for your use case.
                </p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {DEFAULT_RELATED_LINKS.map((item) => (
                    <Link key={item.href} href={item.href} className="rounded-2xl border border-slate-200 p-4 transition hover:border-slate-400">
                      <p className="text-sm font-semibold text-slate-900">{item.label}</p>
                    </Link>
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
