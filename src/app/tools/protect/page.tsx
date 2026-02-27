"use client";

import { useState } from "react";
import { Lock, AlertCircle, ShieldCheck } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { useFileStore } from "@/lib/store";
import { jsPDF } from "jspdf";
import { getPdfJs } from "@/lib/pdf-loader";

export default function ProtectPDFPage() {
    const { files, activeIndex } = useFileStore();
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const handleProtect = async (): Promise<Blob | null> => {
        if (files.length === 0 || !password || password !== confirmPassword) return null;
        try {
            const file = files[activeIndex].file;
            const arrayBuffer = await file.arrayBuffer();

            // Set up PDF.js
            const pdfjsLib = await getPdfJs();
            if (!pdfjsLib) throw new Error("PDF.js failed to load");

            // Load original PDF to get pages
            const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
            const pdf = await loadingTask.promise;

            // Create a new jsPDF document with encryption
            // Note: jspdf encryption is a robust client-side protection
            const doc = new jsPDF({
                orientation: "portrait",
                unit: "pt",
                encryption: {
                    userPassword: password,
                    ownerPassword: password,
                    userPermissions: ["print", "modify", "copy", "annot-forms"]
                }
            });

            const totalPages = pdf.numPages;

            for (let i = 1; i <= totalPages; i++) {
                const page = await pdf.getPage(i);
                const viewport = page.getViewport({ scale: 1.5 });

                const canvas = document.createElement("canvas");
                const context = canvas.getContext("2d");
                if (!context) continue;

                canvas.height = viewport.height;
                canvas.width = viewport.width;

                await page.render({ canvasContext: context, viewport }).promise;

                if (i > 1) doc.addPage();

                const imgData = canvas.toDataURL("image/jpeg", 0.9);
                doc.addImage(
                    imgData,
                    "JPEG",
                    0,
                    0,
                    doc.internal.pageSize.getWidth(),
                    doc.internal.pageSize.getHeight()
                );
            }

            const protectedBlob = doc.output("blob");
            return protectedBlob;
        } catch (error) {
            console.error("Protect failed:", error);
            return null;
        }
    };

    return (
        <ToolLayout
            title="Protect PDF"
            description="Secure your document with military-grade encryption directly in your browser."
            icon={Lock}
            color="text-rose-500"
            bgColor="bg-rose-50"
        >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-6">
                    <FileUploadZone
                        multiple={false}
                        maxFiles={1}
                        label="Drop your PDF here"
                        description="Private & secure encryption"
                    />

                    {files.length > 0 && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 space-y-6 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-[10px] uppercase font-black tracking-widest text-gray-400 mb-2">Secure Password</label>
                                    <input
                                        type="password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50/50 text-sm font-bold focus:ring-2 focus:ring-rose-500 outline-none transition-all"
                                        placeholder="Enter strong password"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] uppercase font-black tracking-widest text-gray-400 mb-2">Confirm Password</label>
                                    <input
                                        type="password"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50/50 text-sm font-bold focus:ring-2 focus:ring-rose-500 outline-none transition-all"
                                        placeholder="Repeat password"
                                    />
                                    {confirmPassword && password !== confirmPassword && (
                                        <p className="text-[10px] text-red-500 mt-2 font-bold uppercase">Passwords do not match</p>
                                    )}
                                </div>
                            </div>

                            <ProcessButton
                                onProcess={handleProtect}
                                label="Encrypt & Download"
                                processingLabel="Securing..."
                                disabled={!password || password !== confirmPassword}
                                outputFilename={`${files[activeIndex]?.name.split('.')[0]}_protected.pdf`}
                            />
                        </div>
                    )}
                </div>

                <div className="relative">
                    <div className="sticky top-24">
                        <div className="rounded-2xl border border-gray-100 bg-white p-12 text-center space-y-4 shadow-sm">
                            <div className="w-16 h-16 rounded-full bg-rose-50 flex items-center justify-center mx-auto transition-transform hover:scale-110">
                                <ShieldCheck className="w-8 h-8 text-rose-500" />
                            </div>
                            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-tight">Zero-Server Security</h3>
                            <p className="text-xs text-gray-500 leading-relaxed max-w-[240px] mx-auto font-medium">
                                Your document is encrypted locally using the standard PDF security handler. No data ever leaves your computer.
                            </p>

                            {password && password === confirmPassword && (
                                <div className="pt-4 flex items-center justify-center gap-2 text-[10px] font-black text-green-500 uppercase bg-green-50 py-2 rounded-full border border-green-100">
                                    <AlertCircle className="w-3.5 h-3.5" />
                                    Ready to Secure
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </ToolLayout>
    );
}
