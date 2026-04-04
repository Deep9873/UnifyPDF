"use client";

import { Unlock, ShieldAlert, AlertCircle } from "lucide-react";
import { useState } from "react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { useFileStore } from "@/lib/store";
import { PDFDocument } from "pdf-lib";

export default function UnlockPDFPage() {
    const { files, activeIndex } = useFileStore();
    const [password, setPassword] = useState("");

    const handleUnlock = async (): Promise<Blob | null> => {
        if (files.length === 0) return null;
        try {
            const file = files[activeIndex].file;
            const arrayBuffer = await file.arrayBuffer();

            // Truly attempt to decrypt with the password
            const pdf = await PDFDocument.load(arrayBuffer, {
                password: password || undefined,
                ignoreEncryption: false,
            } as any);

            const newPdf = await PDFDocument.create();
            const pages = await newPdf.copyPages(pdf, pdf.getPageIndices());
            pages.forEach((p) => newPdf.addPage(p));

            const bytes = await newPdf.save();
            return new Blob([bytes] as any, { type: "application/pdf" });
        } catch (error: any) {
            console.error("Unlock failed:", error);
            if (error.message?.includes("password")) {
                alert("Incorrect password. Please try again.");
            } else {
                alert("This PDF may use an unsupported encryption standard. Server-side qpdf support is needed for this case.");
            }
            return null;
        }
    };

    return (
        <ToolLayout
            title="Unlock PDF"
            description="Remove passwords and restrictions from your PDF files instantly."
            icon={Unlock}
            color="text-amber-500"
            bgColor="bg-amber-50"
        >
            <div className="space-y-8">
                <FileUploadZone multiple={false} maxFiles={1} label="Drop your protected PDF here" />

                {files.length > 0 && (
                    <div className="animate-in fade-in slide-in-from-bottom-4 space-y-6">
                        <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/20 flex gap-4">
                            <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center shrink-0 text-amber-600">
                                <ShieldAlert className="w-6 h-6" />
                            </div>
                            <div>
                                <h4 className="text-sm font-bold mb-1">Decryption Required</h4>
                                <p className="text-xs text-gray-500">Please provide the password to remove all restrictions.</p>
                            </div>
                        </div>

                        <div>
                            <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Internal Password</label>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full px-5 py-3.5 rounded-2xl border-2 border-gray-100 bg-white text-sm focus:border-amber-500 outline-none transition-all shadow-soft"
                                placeholder="Enter PDF password..."
                            />
                        </div>

                        <ProcessButton
                            onProcess={handleUnlock}
                            label="Remove Security"
                            processingLabel="Decrypting..."
                            outputFilename={`${files[activeIndex].name.split('.')[0]}-unlocked.pdf`}
                        />
                    </div>
                )}
            </div>
        </ToolLayout>
    );
}
