"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useDropzone } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import {
    Upload,
    X,
    FileText,
    CheckCircle2,
    AlertCircle,
    Loader2,
} from "lucide-react";
import { cn, formatFileSize } from "@/lib/utils";
import { useFileStore } from "@/lib/store";
import { usePathname } from "next/navigation";

interface FileUploadZoneProps {
    accept?: Record<string, string[]>;
    maxFiles?: number;
    maxSize?: number;
    multiple?: boolean;
    onFilesAdded?: (files: File[]) => void;
    label?: string;
    description?: string;
}

export function FileUploadZone({
    accept = { "application/pdf": [".pdf"] },
    maxFiles = 20,
    maxSize = 50 * 1024 * 1024,
    multiple = true,
    onFilesAdded,
    label = "Drop your PDF files here",
    description = "or click to browse • Max 50MB per file",
}: FileUploadZoneProps) {
    const { files, addFiles, removeFile, activeIndex } = useFileStore();
    const pathname = usePathname();

    const [error, setError] = useState<string | null>(null);
    const [runtimeMaxSize, setRuntimeMaxSize] = useState(maxSize);

    const toolKey = useMemo(() => {
        const parts = pathname.split("/").filter(Boolean);
        const toolIndex = parts.findIndex((p) => p === "tools");
        return toolIndex >= 0 ? parts[toolIndex + 1] || "" : "";
    }, [pathname]);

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
                if (!mounted) return;
                if (typeof data?.maxFileSizeMb === "number" && data.maxFileSizeMb > 0) {
                    setRuntimeMaxSize(data.maxFileSizeMb * 1024 * 1024);
                }
            } catch {
                // Keep component default max size if runtime config fetch fails.
            }
        };
        run();
        return () => {
            mounted = false;
        };
    }, [toolKey]);

    const onDrop = useCallback(
        (acceptedFiles: File[], rejectedFiles: any[]) => {
            if (rejectedFiles.length > 0) {
                const rejection = rejectedFiles[0];
                if (rejection.errors[0]?.code === "file-invalid-type") {
                    setError("Unsupported file format.");
                } else if (rejection.errors[0]?.code === "file-too-large") {
                    setError(`File is too large (max ${Math.floor(runtimeMaxSize / 1024 / 1024)}MB).`);
                } else {
                    setError(rejection.errors[0]?.message);
                }
                setTimeout(() => setError(null), 3000);
                return;
            }

            setError(null);
            addFiles(acceptedFiles);
            onFilesAdded?.(acceptedFiles);
        },
        [addFiles, onFilesAdded]
    );

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept,
        maxFiles,
        maxSize: runtimeMaxSize,
        multiple,
    });

    return (
        <div className="w-full space-y-4">
            <div
                {...getRootProps()}
                className="w-full"
            >
                <motion.div
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    className={cn(
                        "relative flex flex-col items-center justify-center w-full min-h-[220px] rounded-2xl border-2 border-dashed p-5 cursor-pointer transition-all duration-300 sm:min-h-[280px] sm:p-8",
                        isDragActive
                            ? "border-primary-500 bg-primary-50/50 scale-[1.02]"
                            : "border-gray-300 hover:border-primary-400 bg-white hover:bg-gray-50"
                    )}
                >
                    <input {...getInputProps()} />
                    <motion.div
                        animate={isDragActive ? { scale: 1.1, y: -5 } : { scale: 1, y: 0 }}
                        transition={{ type: "spring", stiffness: 300 }}
                    >
                        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500/10 to-secondary-500/10 flex items-center justify-center mb-6">
                            <Upload
                                className={cn(
                                    "w-10 h-10 transition-colors",
                                    isDragActive
                                        ? "text-primary-500"
                                        : "text-gray-400"
                                )}
                            />
                        </div>
                    </motion.div>
                    <p className="text-lg font-semibold text-gray-700 mb-2">
                        {isDragActive ? "Drop files here" : label}
                    </p>
                    <p className="max-w-xs text-center text-sm leading-6 text-gray-500 sm:max-w-none">
                        {description}
                    </p>

                    {/* Error message */}
                    {error && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="absolute bottom-6 flex items-center gap-2 px-4 py-2 rounded-xl bg-red-50 text-red-500 text-xs font-bold border border-red-100 shadow-sm"
                        >
                            <AlertCircle className="w-3.5 h-3.5" />
                            {error}
                        </motion.div>
                    )}

                    {/* Animated border */}
                    {isDragActive && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="absolute inset-0 rounded-2xl border-2 border-primary-500 pointer-events-none"
                            style={{
                                background:
                                    "linear-gradient(135deg, rgba(79,70,229,0.05), rgba(6,182,212,0.05))",
                            }}
                        />
                    )}
                </motion.div>
            </div>

            {/* File List */}
            <AnimatePresence mode="popLayout">
                {(multiple ? files : (files[activeIndex] ? [files[activeIndex]] : (files[0] ? [files[0]] : []))).map((fileItem) => (
                    <motion.div
                        key={fileItem.id}
                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, x: -100, scale: 0.95 }}
                        layout
                        className="flex flex-col items-start gap-3 rounded-xl bg-white border border-gray-200 p-4 shadow-sm sm:flex-row sm:items-center sm:gap-4"
                    >
                        <div className="w-10 h-10 rounded-lg bg-primary-50 flex items-center justify-center flex-shrink-0">
                            <FileText className="w-5 h-5 text-primary-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="break-all text-sm font-medium text-gray-900">
                                {fileItem.name}
                                {!multiple && files.length > 1 && (
                                    <span className="ml-2 text-[10px] text-primary-500 bg-primary-50 px-1.5 py-0.5 rounded-full uppercase font-black">Active</span>
                                )}
                            </p>
                            <p className="text-xs text-gray-500">
                                {formatFileSize(fileItem.size)}
                            </p>
                            {fileItem.status === "processing" && (
                                <div className="mt-2 w-full bg-gray-200 rounded-full h-1.5">
                                    <motion.div
                                        className="bg-gradient-to-r from-primary-500 to-secondary-500 h-1.5 rounded-full"
                                        initial={{ width: "0%" }}
                                        animate={{ width: `${fileItem.progress}%` }}
                                        transition={{ duration: 0.3 }}
                                    />
                                </div>
                            )}
                        </div>
                        <div className="flex w-full items-center justify-end gap-2 sm:w-auto sm:flex-shrink-0">
                            {fileItem.status === "processing" && (
                                <Loader2 className="w-5 h-5 text-primary-500 animate-spin" />
                            )}
                            {fileItem.status === "done" && (
                                <CheckCircle2 className="w-5 h-5 text-accent-500" />
                            )}
                            {fileItem.status === "error" && (
                                <AlertCircle className="w-5 h-5 text-red-500" />
                            )}
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    removeFile(fileItem.id);
                                }}
                                className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                            >
                                <X className="w-4 h-4 text-gray-400" />
                            </button>
                        </div>
                    </motion.div>
                ))}
            </AnimatePresence>
        </div>
    );
}


