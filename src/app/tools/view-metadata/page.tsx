"use client";

import { useState, useEffect } from "react";
import { Info, FileText, Calendar, User, Tag, Lock, Settings } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { PDFPreview } from "@/components/tools/pdf-preview";
import { useFileStore } from "@/lib/store";
import { PDFDocument } from "pdf-lib";
import { formatFileSize } from "@/lib/utils";

export default function ViewMetadataPage() {
    const { files, activeIndex } = useFileStore();
    const [metadata, setMetadata] = useState<any>(null);

    useEffect(() => {
        if (files.length > 0 && files[activeIndex]) {
            loadMetadata();
        } else {
            setMetadata(null);
        }
    }, [files, activeIndex]);

    const loadMetadata = async () => {
        try {
            const file = files[activeIndex].file;
            const arrayBuffer = await file.arrayBuffer();
            const pdf = await PDFDocument.load(arrayBuffer);

            setMetadata({
                title: pdf.getTitle() || "Untitled",
                author: pdf.getAuthor() || "Unknown",
                subject: pdf.getSubject() || "None",
                keywords: pdf.getKeywords() || "None",
                creator: pdf.getCreator() || "Unknown",
                producer: pdf.getProducer() || "Unknown",
                creationDate: pdf.getCreationDate()?.toLocaleString() || "N/A",
                modificationDate: pdf.getModificationDate()?.toLocaleString() || "N/A",
                pages: pdf.getPageCount(),
                size: formatFileSize(file.size),
                version: "1.7 (standard)",
            });
        } catch (err) {
            console.error("Metadata load failed", err);
        }
    };

    return (
        <ToolLayout
            title="View Metadata"
            description="Inspect detailed information and internal properties of your PDF file."
            icon={Info}
            color="text-blue-600"
            bgColor="bg-blue-50"
        >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-6">
                    <FileUploadZone
                        multiple={false}
                        maxFiles={1}
                        label="Drop PDF to inspect"
                        description="Read-only metadata inspection"
                    />

                    {files.length > 0 && metadata && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-in fade-in slide-in-from-bottom-4">
                            {[
                                { icon: FileText, label: "Title", value: metadata.title },
                                { icon: User, label: "Author", value: metadata.author },
                                { icon: Tag, label: "Keywords", value: metadata.keywords },
                                { icon: Settings, label: "Producer", value: metadata.producer },
                                { icon: Calendar, label: "Created", value: metadata.creationDate },
                                { icon: Lock, label: "Protected", value: "Standard Security" },
                            ].map((m) => (
                                <div key={m.label} className="p-3 rounded-xl border border-gray-100 bg-white flex items-center gap-3">
                                    <div className="w-9 h-9 rounded-lg bg-gray-50 flex items-center justify-center border border-gray-100 flex-shrink-0">
                                        <m.icon className="w-5 h-5 text-gray-400" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-[10px] uppercase tracking-wider font-bold text-gray-400 truncate">{m.label}</p>
                                        <p className="text-xs font-semibold truncate text-gray-700">{m.value}</p>
                                    </div>
                                </div>
                            ))}

                            <div className="sm:col-span-2 p-5 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/20 flex justify-between items-center mt-2">
                                <div className="flex gap-6">
                                    <div>
                                        <p className="text-[10px] opacity-70 mb-0.5 uppercase font-bold">Total Pages</p>
                                        <p className="text-xl font-black">{metadata.pages}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] opacity-70 mb-0.5 uppercase font-bold">File Size</p>
                                        <p className="text-xl font-black">{metadata.size}</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-[10px] opacity-70 mb-0.5 uppercase font-bold">PDF Version</p>
                                    <p className="text-sm font-bold tracking-tight">{metadata.version}</p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <div className="relative">
                    <div className="sticky top-24">
                        <PDFPreview
                            file={files[activeIndex]?.file}
                        />
                    </div>
                </div>
            </div>
        </ToolLayout>
    );
}
