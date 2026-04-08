"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Tool } from "@/lib/constants";
import { isLocalProcessingTool } from "@/lib/local-processing";

interface ToolCardProps {
    tool: Tool;
    index: number;
}

export function ToolCard({ tool, index }: ToolCardProps) {
    const isPrivateInBrowser = isLocalProcessingTool(tool.id);

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05, duration: 0.4 }}
        >
            <Link href={tool.href}>
                <div className="group relative p-6 h-full min-h-[220px] rounded-2xl bg-white border border-gray-200 hover:border-brand-primary shadow-sm hover:shadow-glass transition-all duration-300 hover:-translate-y-1 cursor-pointer overflow-hidden flex flex-col">
                    <div className="absolute inset-0 bg-gradient-to-br from-brand-primary/0 via-transparent to-brand-secondary/0 group-hover:from-brand-primary/5 group-hover:to-brand-secondary/5 transition-all duration-500" />

                    <div className="relative z-10 flex flex-col h-full">
                        <div
                            className={cn(
                                "w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110",
                                tool.bgColor
                            )}
                        >
                            <tool.icon className={cn("w-6 h-6", tool.color)} />
                        </div>
                        <h3 className="text-base font-bold text-gray-900 mb-2 group-hover:text-brand-primary transition-colors">
                            {tool.name}
                        </h3>
                        {isPrivateInBrowser ? (
                            <span className="mb-2 inline-flex w-fit rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-emerald-700">
                                Private in browser
                            </span>
                        ) : null}
                        <p className="text-sm text-gray-500 leading-relaxed line-clamp-2">
                            {tool.description}
                        </p>
                    </div>

                    {/* Arrow indicator */}
                    <div className="absolute top-6 right-6 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-x-2 group-hover:translate-x-0">
                        <svg className="w-5 h-5 text-brand-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                        </svg>
                    </div>
                </div>
            </Link>
        </motion.div>
    );
}
