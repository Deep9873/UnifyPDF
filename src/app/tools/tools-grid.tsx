"use client";

import { useEffect, useMemo, useState } from "react";
import { CATEGORIES } from "@/lib/constants";
import { ToolCard } from "@/components/ui/tool-card";
import { cn, formatFileSize } from "@/lib/utils";
import { useFileStore } from "@/lib/store";
import { X, FileText, ChevronRight, Search } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { usePublicToolCatalog } from "@/components/providers/public-tool-catalog-provider";

export function ToolsGrid() {
    const [active, setActive] = useState("all");
    const router = useRouter();
    const [query, setQuery] = useState("");
    const [popularRank, setPopularRank] = useState<Map<string, number>>(new Map());
    const { files, clearFiles, removeFile } = useFileStore();
    const { tools } = usePublicToolCatalog();
    const normalizedQuery = query.trim().toLowerCase();

    useEffect(() => {
        if (typeof window === "undefined") return;
        const syncFromUrl = () => {
            const q = new URLSearchParams(window.location.search).get("q") || "";
            setQuery((prev) => (prev === q ? prev : q));
        };
        syncFromUrl();
        window.addEventListener("popstate", syncFromUrl);
        return () => window.removeEventListener("popstate", syncFromUrl);
    }, []);

    useEffect(() => {
        if (typeof window === "undefined") return;
        const currentQ = (new URLSearchParams(window.location.search).get("q") || "").trim();
        const nextQ = query.trim();
        if (currentQ === nextQ) return;

        const params = new URLSearchParams(window.location.search);
        if (nextQ) {
            params.set("q", nextQ);
        } else {
            params.delete("q");
        }
        const queryString = params.toString();
        router.replace(queryString ? `/tools?${queryString}` : "/tools", { scroll: false });
    }, [query, router]);

    useEffect(() => {
        let mounted = true;
        fetch("/api/public/tools/popular", { cache: "no-store" })
            .then((r) => r.json())
            .then((json) => {
                if (!mounted) return;
                const rank = new Map<string, number>();
                (json?.tools || []).forEach((item: { tool: string }, index: number) => {
                    rank.set(item.tool, index);
                });
                setPopularRank(rank);
            })
            .catch(() => undefined);
        return () => {
            mounted = false;
        };
    }, []);

    const filtered = useMemo(() => {
        const ordered = [...tools].sort((a, b) => {
            const ar = popularRank.has(a.id) ? popularRank.get(a.id)! : Number.MAX_SAFE_INTEGER;
            const br = popularRank.has(b.id) ? popularRank.get(b.id)! : Number.MAX_SAFE_INTEGER;
            if (ar !== br) return ar - br;
            return a.name.localeCompare(b.name);
        });
        const byCategory = active === "all" ? ordered : ordered.filter((t) => t.category === active);
        if (!normalizedQuery) return byCategory;
        return byCategory.filter((tool) => {
            const haystack = `${tool.name} ${tool.description} ${tool.id} ${tool.category}`.toLowerCase();
            return haystack.includes(normalizedQuery);
        });
    }, [active, normalizedQuery, popularRank, tools]);

    return (
        <div className="space-y-12">
            {/* Active Files Banner */}
            <AnimatePresence>
                {files.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                    >
                        <div className="p-6 rounded-3xl bg-primary-500/5 border border-primary-100 mb-12">
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center">
                                        <FileText className="w-5 h-5 text-primary-600" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-gray-900">Files in Queue</h3>
                                        <p className="text-xs text-gray-500">{files.length} file(s) ready for action</p>
                                    </div>
                                </div>
                                <button
                                    onClick={clearFiles}
                                    className="text-xs font-semibold text-primary-600 hover:text-primary-700 underline"
                                >
                                    Clear all files
                                </button>
                            </div>

                            <div className="flex flex-wrap gap-3">
                                {files.map((file) => (
                                    <div
                                        key={file.id}
                                        className="flex items-center gap-3 pl-3 pr-2 py-2 rounded-xl bg-white border border-gray-100 shadow-sm transition-all hover:border-primary-300 group"
                                    >
                                        <span className="text-xs font-medium text-gray-700 max-w-[120px] truncate">
                                            {file.name}
                                        </span>
                                        <span className="text-[10px] text-gray-400 tabular-nums">
                                            {formatFileSize(file.size)}
                                        </span>
                                        <button
                                            onClick={() => removeFile(file.id)}
                                            className="p-1 rounded-md opacity-0 group-hover:opacity-100 hover:bg-gray-100 transition-all"
                                        >
                                            <X className="w-3 h-3 text-gray-400" />
                                        </button>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-8 flex items-center gap-2 text-sm text-primary-600 font-medium animate-pulse">
                                <ChevronRight className="w-4 h-4" />
                                Now select a tool below to process these files
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="space-y-10">
                <div className="mx-auto w-full max-w-2xl">
                    <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <input
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search tools by name, use-case, or keyword"
                            className="w-full rounded-2xl border border-gray-200 bg-white py-3 pl-10 pr-10 text-sm text-gray-800 outline-none transition focus:border-primary-300 focus:ring-2 focus:ring-primary-100"
                        />
                        {query && (
                            <button
                                onClick={() => setQuery("")}
                                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-gray-400 hover:bg-gray-100"
                                aria-label="Clear search"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        )}
                    </div>
                    <p className="mt-2 text-xs text-gray-500">
                        {filtered.length} tool{filtered.length === 1 ? "" : "s"} found
                    </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2">
                    {CATEGORIES.map((cat) => (
                        <button
                            key={cat.id}
                            onClick={() => setActive(cat.id)}
                            className={cn(
                                "px-5 py-2.5 rounded-xl text-sm font-semibold transition-all border",
                                active === cat.id
                                    ? "bg-primary-500 border-primary-500 text-white shadow-lg shadow-primary-500/25"
                                    : "bg-white text-gray-600 border-gray-100 hover:border-primary-300"
                            )}
                        >
                            {cat.label}
                        </button>
                    ))}
                </div>

                {filtered.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {filtered.map((tool, i) => (
                            <ToolCard key={tool.id} tool={tool} index={i} />
                        ))}
                    </div>
                ) : (
                    <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-8 text-center">
                        <p className="text-sm font-semibold text-gray-700">No tools matched your search</p>
                        <p className="mt-1 text-xs text-gray-500">Try a broader keyword like convert, compress, or redact.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
