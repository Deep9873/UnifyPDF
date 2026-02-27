"use client";

import { useState } from "react";
import { RotateCw } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { useFileStore } from "@/lib/store";
import { PDFDocument, degrees } from "pdf-lib";
import { cn } from "@/lib/utils";

const ROTATIONS = [
    { value: 90, label: "90°" },
    { value: 180, label: "180°" },
    { value: 270, label: "270°" },
];

export default function RotatePDFPage() {
    const { files } = useFileStore();
    const [rotation, setRotation] = useState(90);

    const handleRotate = async (): Promise<Blob | null> => {
        if (files.length === 0) return null;
        try {
            const arrayBuffer = await files[0].file.arrayBuffer();
            const pdf = await PDFDocument.load(arrayBuffer);
            const pages = pdf.getPages();
            pages.forEach((page) => {
                page.setRotation(degrees(page.getRotation().angle + rotation));
            });
            const bytes = await pdf.save();
            const out = new Uint8Array(bytes);
            return new Blob([out], { type: "application/pdf" });
        } catch (error) {
            console.error("Rotate failed:", error);
            return null;
        }
    };

    return (
        <ToolLayout
            title="Rotate PDF"
            description="Rotate all pages of your PDF to any angle."
            icon={RotateCw}
            color="text-cyan-500"
            bgColor="bg-cyan-50"
        >
            <div className="space-y-6">
                <FileUploadZone
                    multiple={false}
                    maxFiles={1}
                    label="Drop your PDF here"
                    description="Upload a PDF to rotate"
                />

                {files.length > 0 && (
                    <>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-3">
                                Rotation Angle
                            </label>
                            <div className="flex items-center gap-3">
                                {ROTATIONS.map((r) => (
                                    <button
                                        key={r.value}
                                        onClick={() => setRotation(r.value)}
                                        className={cn(
                                            "flex-1 py-3 rounded-xl text-sm font-medium border transition-all",
                                            rotation === r.value
                                                ? "bg-primary-50 border-primary-300 text-primary-600"
                                                : "border-gray-200 text-gray-500"
                                        )}
                                    >
                                        <RotateCw className={cn("w-5 h-5 mx-auto mb-1", rotation === r.value ? "text-primary-500" : "text-gray-400")} />
                                        {r.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <ProcessButton
                            onProcess={handleRotate}
                            label="Rotate PDF"
                            processingLabel="Rotating..."
                            outputFilename="rotated.pdf"
                        />
                    </>
                )}
            </div>
        </ToolLayout>
    );
}
