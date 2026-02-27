"use client";

import { useState, useEffect } from "react";
import { FileText, Info } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { PDFPreview } from "@/components/tools/pdf-preview";
import { useFileStore } from "@/lib/store";
import { PDFDocument } from "pdf-lib";
import { cn } from "@/lib/utils";

export default function MetadataPage() {
    const { files, activeIndex } = useFileStore();
    const [title, setTitle] = useState("");
    const [author, setAuthor] = useState("");
    const [subject, setSubject] = useState("");
    const [keywords, setKeywords] = useState("");
    const [loaded, setLoaded] = useState(false);

    // Load metadata whenever the active file changes
    useEffect(() => {
        if (files.length > 0 && files[activeIndex]) {
            loadMetadata();
        } else {
            setLoaded(false);
            setTitle("");
            setAuthor("");
            setSubject("");
            setKeywords("");
        }
    }, [files, activeIndex]);

    const loadMetadata = async () => {
        try {
            const file = files[activeIndex].file;
            const arrayBuffer = await file.arrayBuffer();
            const pdf = await PDFDocument.load(arrayBuffer);
            setTitle(pdf.getTitle() || "");
            setAuthor(pdf.getAuthor() || "");
            setSubject(pdf.getSubject() || "");
            setKeywords(pdf.getKeywords() || "");
            setLoaded(true);
        } catch (err) {
            console.error("Failed to load metadata", err);
        }
    };

    const handleSave = async (): Promise<Blob | null> => {
        if (files.length === 0) return null;
        try {
            const arrayBuffer = await files[activeIndex].file.arrayBuffer();
            const pdf = await PDFDocument.load(arrayBuffer);

            pdf.setTitle(title);
            pdf.setAuthor(author);
            pdf.setSubject(subject);
            pdf.setKeywords(keywords.split(",").map(k => k.trim()).filter(k => k));

            pdf.setProducer("UnifyPDF");
            pdf.setModificationDate(new Date());

            const bytes = await pdf.save();
            return new Blob([bytes] as any, { type: "application/pdf" });
        } catch (error) {
            console.error("Metadata edit failed:", error);
            return null;
        }
    };

    return (
        <ToolLayout
            title="Edit Metadata"
            description="View and modify document properties like title, author, and keywords."
            icon={FileText}
            color="text-slate-500"
            bgColor="bg-slate-50"
        >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-6">
                    <FileUploadZone
                        multiple={false}
                        maxFiles={1}
                        label="Drop your PDF here"
                        description="View internal PDF properties"
                    />

                    {files.length > 0 && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 space-y-6 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                            <div className="space-y-4">
                                {[
                                    { id: "title", label: "Document Title", value: title, setter: setTitle },
                                    { id: "author", label: "Author", value: author, setter: setAuthor },
                                    { id: "subject", label: "Subject / Description", value: subject, setter: setSubject },
                                    { id: "keywords", label: "Keywords (comma separated)", value: keywords, setter: setKeywords },
                                ].map((field) => (
                                    <div key={field.id}>
                                        <label className="block text-[10px] uppercase font-bold text-gray-400 mb-1.5 ml-1">{field.label}</label>
                                        <input
                                            type="text"
                                            value={field.value}
                                            onChange={(e) => field.setter(e.target.value)}
                                            className="w-full px-4 py-3 rounded-xl border border-gray-100 bg-gray-50 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all"
                                            placeholder={`Enter ${field.id}`}
                                        />
                                    </div>
                                ))}
                            </div>

                            <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 text-slate-500 border border-slate-100">
                                <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                <p className="text-[11px] leading-relaxed">
                                    Updating metadata helps in document searchability and professional presentation. All changes are processed locally for privacy.
                                </p>
                            </div>

                            <ProcessButton
                                onProcess={handleSave}
                                label="Update Metadata"
                                processingLabel="Saving properties..."
                                outputFilename={`${files[activeIndex]?.name.split('.')[0]}-info.pdf`}
                            />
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
