"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import JSZip from "jszip";
import {
    Download,
    Loader2,
    CheckCircle2,
    AlertCircle,
    RotateCw,
    X,
    LogIn,
    ExternalLink,
    Zap,
    Layers3,
    Lock,
    Server,
    TimerReset,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { usePathname, useRouter } from "next/navigation";
import { useFileStore, useUserStore } from "@/lib/store";
import { buildApiUrl, getApiBaseUrl } from "@/lib/client/api-base";

type ProcessRequestOptions = {
    priority?: boolean;
    fileOverride?: {
        file: File;
        name: string;
        size: number;
    };
};

type AuthMeResponse = {
    user?: {
        id: string;
        email: string;
        name: string | null;
        plan: "FREE" | "PRO";
        dailyUses: number;
        adminRole?: string;
    };
};

type WorkerHealthResponse = {
    ok: boolean;
    service: string;
    queue?: {
        running?: { total: number; pro: number; free: number };
        queued?: { total: number; pro: number; free: number };
        limits?: { maxTotal: number; queueTimeoutMs: number };
        saturated?: boolean;
    };
    uptimeSec?: number;
    timestamp?: string;
};

interface ProcessButtonProps {
    onProcess: (options?: ProcessRequestOptions) => Promise<Blob | null>;
    label?: string;
    processingLabel?: string;
    disabled?: boolean;
    outputFilename?: string;
    enableBulkProcessing?: boolean;
    showPremiumFeatureHints?: boolean;
}

export function ProcessButton({
    onProcess,
    label = "Process",
    processingLabel = "Processing...",
    disabled = false,
    outputFilename = "output.pdf",
    enableBulkProcessing = false,
    showPremiumFeatureHints = true,
}: ProcessButtonProps) {
    const router = useRouter();
    const pathname = usePathname();
    const { files, activeIndex } = useFileStore();
    const user = useUserStore((s) => s.user);
    const setUser = useUserStore((s) => s.setUser);
    const onProcessRef = useRef(onProcess);
    const [resultName, setResultName] = useState(outputFilename);
    const [status, setStatus] = useState<"idle" | "processing" | "done" | "error">("idle");
    const [result, setResult] = useState<Blob | null>(null);
    const [progress, setProgress] = useState(0);
    const [gateModal, setGateModal] = useState<null | {
        mode: "usage_limit" | "auth_bulk" | "auth_priority";
        title: string;
        description: string;
    }>(null);
    const [priorityEnabled, setPriorityEnabled] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [workerHealth, setWorkerHealth] = useState<WorkerHealthResponse | null>(null);
    const [workerHealthUnavailable, setWorkerHealthUnavailable] = useState(false);

    const tool = useMemo(
        () => pathname.split("/").filter(Boolean).slice(-1)[0] || "unknown",
        [pathname]
    );

    const activeFile = files[activeIndex];
    const isBulkRequest = enableBulkProcessing && files.length > 1;
    const hasSignedInAccess = Boolean(user?.id);
    const externalWorkerEnabled = Boolean(getApiBaseUrl());

    useEffect(() => {
        onProcessRef.current = onProcess;
    }, [onProcess]);

    useEffect(() => {
        setResultName(outputFilename);
    }, [outputFilename]);

    useEffect(() => {
        if (!hasSignedInAccess && priorityEnabled) {
            setPriorityEnabled(false);
        }
    }, [hasSignedInAccess, priorityEnabled]);

    useEffect(() => {
        if (!externalWorkerEnabled) {
            setWorkerHealth(null);
            setWorkerHealthUnavailable(false);
            return;
        }

        let cancelled = false;

        const fetchWorkerHealth = async () => {
            try {
                const res = await fetch(buildApiUrl("/healthz"), {
                    cache: "no-store",
                    credentials: "include",
                });
                if (!res.ok) throw new Error("worker_health_unavailable");
                const json = (await res.json()) as WorkerHealthResponse;
                if (cancelled) return;
                setWorkerHealth(json);
                setWorkerHealthUnavailable(false);
            } catch {
                if (cancelled) return;
                setWorkerHealthUnavailable(true);
            }
        };

        void fetchWorkerHealth();
        const interval = window.setInterval(fetchWorkerHealth, status === "processing" ? 4000 : 15000);

        return () => {
            cancelled = true;
            window.clearInterval(interval);
        };
    }, [externalWorkerEnabled, status]);

    const getExt = (name: string) => {
        const idx = name.lastIndexOf(".");
        return idx >= 0 ? name.slice(idx) : "";
    };

    const getBase = (name: string) => {
        const idx = name.lastIndexOf(".");
        return idx >= 0 ? name.slice(0, idx) : name;
    };

    const withTimeout = async <T,>(
        promise: Promise<T>,
        timeoutMs: number,
        message: string
    ): Promise<T> => {
        let timer: number | undefined;
        try {
            return await Promise.race([
                promise,
                new Promise<T>((_, reject) => {
                    timer = window.setTimeout(() => reject(new Error(message)), timeoutMs);
                }),
            ]);
        } finally {
            if (timer) {
                window.clearTimeout(timer);
            }
        }
    };

    const fetchJsonWithTimeout = async <T,>(
        input: RequestInfo | URL,
        init: RequestInit,
        timeoutMs = 4000
    ): Promise<{ ok: boolean; status: number; json: T | null }> => {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), timeoutMs);
        try {
            const res = await fetch(input, {
                ...init,
                signal: controller.signal,
            });
            const json = (await res.json().catch(() => null)) as T | null;
            return { ok: res.ok, status: res.status, json };
        } finally {
            window.clearTimeout(timer);
        }
    };

    const checkUsageGate = async (): Promise<boolean> => {
        try {
            const { ok, status, json } = await fetchJsonWithTimeout<
                | {
                    allowed?: boolean;
                    requiresAuth?: boolean;
                    message?: string;
                }
                | null
            >(
                "/api/usage/guard",
                {
                    method: "POST",
                    credentials: "include",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ tool }),
                },
                3500
            );

            if (ok && json?.allowed !== false) {
                return true;
            }

            if (status === 429 || json?.allowed === false) {
                setGateModal({
                    mode: "usage_limit",
                    title: "Daily free limit reached",
                    description:
                        json?.message ||
                        "You have reached the anonymous daily limit. Log in to continue with unlimited operations.",
                });
                return false;
            }

            return true;
        } catch {
            // Do not block usage when guard endpoint is temporarily unreachable.
            return true;
        }
    };

    const logUsage = async (payload: {
        inputName: string;
        inputSize: number;
        outputSize: number;
        processingMs: number;
        success: boolean;
    }) => {
        await fetch("/api/dashboard/usage/log", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                tool,
                ...payload,
            }),
        }).catch(() => undefined);
    };

    const handleSingleProcess = async () => {
        setErrorMessage(null);
        setStatus("processing");
        setProgress(5);
        const allowed = await checkUsageGate();
        if (!allowed) {
            setStatus("idle");
            setProgress(0);
            return;
        }

        setProgress(0);
        const startedAt = Date.now();
        const interval = setInterval(() => {
            setProgress((p) => Math.min(p + Math.random() * 15, 90));
        }, 300);

        try {
            const blob = await withTimeout(
                onProcessRef.current({
                    priority: hasSignedInAccess && priorityEnabled,
                    fileOverride: activeFile
                        ? {
                            file: activeFile.file,
                            name: activeFile.name,
                            size: activeFile.size,
                        }
                        : undefined,
                }),
                240000,
                "Processing timed out for this file."
            );
            clearInterval(interval);
            setProgress(100);
            const blobName =
                blob && typeof blob === "object" && "name" in blob
                    ? (blob as Blob & { name?: string }).name
                    : undefined;
            setResultName(blobName || outputFilename);

            await logUsage({
                inputName: activeFile?.name || "document.pdf",
                inputSize: activeFile?.size || 0,
                outputSize: blob?.size || 0,
                processingMs: Date.now() - startedAt,
                success: Boolean(blob),
            });

            if (blob) {
                setResult(blob);
                setStatus("done");
            } else {
                setErrorMessage("Conversion failed. Please try a different file or settings.");
                setStatus("error");
            }
        } catch {
            clearInterval(interval);
            await logUsage({
                inputName: activeFile?.name || "document.pdf",
                inputSize: activeFile?.size || 0,
                outputSize: 0,
                processingMs: Date.now() - startedAt,
                success: false,
            });
            setErrorMessage("Processing failed due to a temporary error.");
            setStatus("error");
        }
    };

    const handleBulkProcess = async () => {
        setErrorMessage(null);
        setStatus("processing");
        setProgress(5);
        let hasExtendedAccess = hasSignedInAccess;
        if (!hasExtendedAccess) {
            try {
                const { json: meJson } = await fetchJsonWithTimeout<AuthMeResponse | null>(
                    "/api/auth/me",
                    {
                        cache: "no-store",
                        credentials: "include",
                    },
                    3500
                );
                if (meJson?.user) {
                    setUser({
                        ...meJson.user,
                        name: meJson.user.name ?? "",
                    });
                    hasExtendedAccess = true;
                }
            } catch {
                // Keep fallback behavior.
            }
        }

        if (!hasExtendedAccess) {
            setStatus("idle");
            setProgress(0);
            setGateModal({
                mode: "auth_bulk",
                title: "Log in to use bulk processing",
                description:
                    "Bulk processing is available for signed-in users. Log in once to process multiple files in one run.",
            });
            return;
        }

        setStatus("processing");
        setProgress(10);
        setResult(null);
        const zip = new JSZip();
        const templateInputBase = getBase(activeFile?.name || "file");
        const templateOutputBase = getBase(outputFilename);
        const templateSuffix = templateOutputBase.startsWith(templateInputBase)
            ? templateOutputBase.slice(templateInputBase.length)
            : "-processed";
        const templateExt = getExt(outputFilename) || ".pdf";
        const canUsePriority = hasExtendedAccess && priorityEnabled;

        let successCount = 0;
        let failedCount = 0;
        let firstFailure: string | null = null;
        for (let i = 0; i < files.length; i += 1) {
            const fileItem = files[i];

            const startedAt = Date.now();
            try {
                const blob = await withTimeout(
                    onProcessRef.current({
                        priority: canUsePriority,
                        fileOverride: {
                            file: fileItem.file,
                            name: fileItem.name,
                            size: fileItem.size,
                        },
                    }),
                    240000,
                    `Timed out while processing ${fileItem.name}`
                );
                const succeeded = Boolean(blob);
                const outputSize = blob?.size || 0;

                await logUsage({
                    inputName: fileItem.name,
                    inputSize: fileItem.size,
                    outputSize,
                    processingMs: Date.now() - startedAt,
                    success: succeeded,
                });

                if (blob) {
                    const outName = `${getBase(fileItem.name)}${templateSuffix}${templateExt}`;
                    zip.file(outName, blob);
                    successCount += 1;
                } else {
                    failedCount += 1;
                    if (!firstFailure) {
                        firstFailure = `${fileItem.name}: no output generated`;
                    }
                }
            } catch (error) {
                failedCount += 1;
                if (!firstFailure) {
                    firstFailure =
                        error instanceof Error && error.message
                            ? `${fileItem.name}: ${error.message}`
                            : `${fileItem.name}: processing failed`;
                }
                await logUsage({
                    inputName: fileItem.name,
                    inputSize: fileItem.size,
                    outputSize: 0,
                    processingMs: Date.now() - startedAt,
                    success: false,
                });
            } finally {
                setProgress(Math.round(((i + 1) / files.length) * 100));
            }
        }

        if (successCount === 0) {
            setErrorMessage(
                firstFailure
                    ? `No files were converted. ${firstFailure}`
                    : "No files were converted. Try different files or process one file first."
            );
            setStatus("error");
            return;
        }

        const zipBlob = await zip.generateAsync({ type: "blob" });
        setResult(zipBlob);
        setResultName(`unifypdf-bulk-${tool}.zip`);
        if (failedCount > 0) {
            setErrorMessage(`${failedCount} file(s) failed and were skipped in the ZIP.`);
        }
        setStatus("done");
    };

    const handleProcess = async () => {
        if (isBulkRequest) {
            await handleBulkProcess();
            return;
        }
        await handleSingleProcess();
    };

    const handleDownload = () => {
        if (!result) return;
        const url = URL.createObjectURL(result);
        const a = document.createElement("a");
        a.href = url;
        a.download = resultName || outputFilename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleReset = () => {
        setStatus("idle");
        setResult(null);
        setProgress(0);
        setErrorMessage(null);
    };

    const queueSummary = workerHealth?.queue;
    const queuedJobs = queueSummary?.queued?.total || 0;
    const runningJobs = queueSummary?.running?.total || 0;
    const queueTimeoutMinutes = Math.max(
        1,
        Math.round(((queueSummary?.limits?.queueTimeoutMs || 60000) / 1000 / 60) * 10) / 10
    );
    const showWorkerStatus = externalWorkerEnabled && (status === "processing" || Boolean(workerHealth));
    const workerStatusTone = workerHealthUnavailable
        ? "border-amber-200 bg-amber-50 text-amber-800"
        : queueSummary?.saturated || queuedJobs > 0
            ? "border-orange-200 bg-orange-50 text-orange-800"
            : "border-sky-200 bg-sky-50 text-sky-800";
    const workerStatusText = workerHealthUnavailable
        ? "The processing server is reachable but health details are temporarily unavailable."
        : queueSummary?.saturated || queuedJobs > 0
            ? `Backend worker is busy: ${runningJobs} running, ${queuedJobs} queued. Office, media, and CAD tools may take 1-3 minutes on our current server.`
            : `Backend worker is ready: ${runningJobs} running, ${queuedJobs} queued. Server-side tools may still take up to ${queueTimeoutMinutes} minutes for large files.`;

    return (
        <div className="space-y-4">
            {showPremiumFeatureHints && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                        type="button"
                        onClick={() => {
                            if (!enableBulkProcessing && files.length <= 1) return;
                            if (!hasSignedInAccess) {
                                setGateModal({
                                    mode: "auth_bulk",
                                    title: "Log in to use bulk processing",
                                    description:
                                        "Sign in to process multiple files in one click and keep your workflow moving.",
                                });
                            }
                        }}
                        className={cn(
                            "rounded-2xl border p-4 text-left transition",
                            enableBulkProcessing
                                ? hasSignedInAccess
                                    ? "border-emerald-200 bg-emerald-50"
                                    : "border-amber-200 bg-amber-50 hover:border-amber-300"
                                : "border-gray-200 bg-gray-50"
                        )}
                    >
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Layers3 className="h-4 w-4 text-slate-700" />
                                <p className="text-sm font-semibold text-slate-900">Bulk Upload</p>
                            </div>
                            {enableBulkProcessing ? (
                                hasSignedInAccess ? (
                                    <span className="rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                                        Active
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-500 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                                        <Lock className="h-3 w-3" />
                                        Login
                                    </span>
                                )
                            ) : (
                                <span className="rounded-md bg-slate-300 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                                    Single-file Tool
                                </span>
                            )}
                        </div>
                        <p className="mt-2 text-xs text-slate-600">
                            {enableBulkProcessing
                                ? "Process all selected files in one run."
                                : "This tool currently processes one file at a time."}
                        </p>
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            if (!hasSignedInAccess) {
                                setGateModal({
                                    mode: "auth_priority",
                                    title: "Log in to enable priority processing",
                                    description:
                                        "Priority processing is available for signed-in users. Log in to enable faster queue handling.",
                                });
                                return;
                            }
                            setPriorityEnabled((v) => !v);
                        }}
                        className={cn(
                            "rounded-2xl border p-4 text-left transition",
                            hasSignedInAccess
                                ? priorityEnabled
                                    ? "border-violet-300 bg-violet-50"
                                    : "border-gray-200 bg-white hover:border-violet-200"
                                : "border-amber-200 bg-amber-50 hover:border-amber-300"
                        )}
                    >
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Zap className="h-4 w-4 text-slate-700" />
                                <p className="text-sm font-semibold text-slate-900">Priority Processing</p>
                            </div>
                            {hasSignedInAccess ? (
                                <span
                                    className={cn(
                                        "rounded-md px-2 py-0.5 text-[10px] font-bold uppercase",
                                        priorityEnabled
                                            ? "bg-violet-600 text-white"
                                            : "bg-slate-200 text-slate-700"
                                    )}
                                >
                                    {priorityEnabled ? "Enabled" : "Optional"}
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-1 rounded-md bg-amber-500 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                                    <Lock className="h-3 w-3" />
                                    Login
                                </span>
                            )}
                        </div>
                        <p className="mt-2 text-xs text-slate-600">
                            {hasSignedInAccess
                                ? "Toggle to prioritize this job in processing queues."
                                : "Sign in to enable faster queue priority for processing."}
                        </p>
                    </button>
                </div>
            )}

            {/* Progress bar */}
            {status === "processing" && (
                <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                    <motion.div
                        className="bg-gradient-to-r from-brand-primary to-brand-secondary h-2 rounded-full"
                        initial={{ width: "0%" }}
                        animate={{ width: `${progress}%` }}
                        transition={{ duration: 0.3 }}
                    />
                </div>
            )}

            {showWorkerStatus && (
                <div className={cn("flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm", workerStatusTone)}>
                    {workerHealthUnavailable ? (
                        <TimerReset className="mt-0.5 h-4 w-4 flex-shrink-0" />
                    ) : (
                        <Server className="mt-0.5 h-4 w-4 flex-shrink-0" />
                    )}
                    <div className="space-y-1">
                        <p className="font-semibold">
                            {status === "processing" ? "Server-side processing in progress" : "Backend worker status"}
                        </p>
                        <p className="leading-6">{workerStatusText}</p>
                    </div>
                </div>
            )}

            <div className="flex items-center gap-3">
                {status === "idle" && (
                    <button
                        onClick={handleProcess}
                        disabled={disabled}
                        className={cn(
                            "flex-1 flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl text-sm font-semibold transition-all",
                            disabled
                                ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                                : "bg-gradient-to-r from-brand-primary to-brand-secondary text-white hover:shadow-xl hover:shadow-brand-primary/25 hover:-translate-y-0.5"
                        )}
                    >
                        {isBulkRequest ? `Process All Files (${files.length})` : label}
                    </button>
                )}

                {status === "processing" && (
                    <button
                        disabled
                        className="flex-1 flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl text-sm font-semibold bg-brand-primary/80 text-white cursor-wait"
                    >
                        <Loader2 className="w-5 h-5 animate-spin" />
                        {processingLabel}
                    </button>
                )}

                {status === "done" && (
                    <>
                        <motion.button
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            onClick={handleDownload}
                            className="flex-1 flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl text-sm font-semibold bg-accent-500 text-white hover:bg-accent-600 hover:shadow-xl transition-all hover:-translate-y-0.5"
                        >
                            <Download className="w-5 h-5" />
                            Download
                        </motion.button>
                        <button
                            onClick={handleReset}
                            className="p-3.5 rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-100 transition-colors"
                        >
                            <RotateCw className="w-5 h-5" />
                        </button>
                    </>
                )}

                {status === "error" && (
                    <>
                        <div className="flex-1 flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl text-sm font-semibold bg-red-50 text-red-500 border border-red-200">
                            <AlertCircle className="w-5 h-5" />
                            {errorMessage || "Processing failed. Try again."}
                        </div>
                        <button
                            onClick={handleReset}
                            className="p-3.5 rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-100 transition-colors"
                        >
                            <RotateCw className="w-5 h-5" />
                        </button>
                    </>
                )}
            </div>

            {/* Success animation */}
            <AnimatePresence>
                {status === "done" && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center gap-2 text-sm text-accent-600"
                    >
                        <CheckCircle2 className="w-4 h-4" />
                        File processed successfully! Click download to save.
                    </motion.div>
                )}
            </AnimatePresence>

            {status === "done" && errorMessage && (
                <div className="flex items-center gap-2 text-sm text-amber-700">
                    <AlertCircle className="w-4 h-4" />
                    {errorMessage}
                </div>
            )}

            <AnimatePresence>
                {gateModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[120] grid place-items-center bg-slate-900/45 p-4"
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.96, y: 10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: 10 }}
                            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
                        >
                            <div className="mb-3 flex items-start justify-between">
                                <div className="flex items-center gap-2">
                                    <LogIn className="h-5 w-5 text-brand-primary" />
                                    <h3 className="text-base font-bold text-slate-900">{gateModal.title}</h3>
                                </div>
                                <button
                                    onClick={() => setGateModal(null)}
                                    className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <p className="text-sm leading-6 text-slate-600">{gateModal.description}</p>

                            <div className="mt-5 flex flex-wrap gap-2">
                                {(gateModal.mode === "usage_limit" ||
                                    gateModal.mode === "auth_bulk" ||
                                    gateModal.mode === "auth_priority") && (
                                    <button
                                        onClick={() => {
                                            setGateModal(null);
                                            router.push("/auth/login");
                                        }}
                                        className="rounded-xl bg-[linear-gradient(to_right,#432371,#faae7b)] px-4 py-2 text-sm font-semibold text-white"
                                    >
                                        Login for Unlimited
                                    </button>
                                )}

                                <a
                                    href="https://instagram.com/unifypdf"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
                                >
                                    Contact on Instagram
                                    <ExternalLink className="h-4 w-4" />
                                </a>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
