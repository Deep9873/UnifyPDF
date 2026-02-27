"use client";

import { Image } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { useFileStore } from "@/lib/store";
import { PDFDocument } from "pdf-lib";

export default function JpgToPdfPage() {
    const { files } = useFileStore();

    const handleConvert = async (): Promise<Blob | null> => {
        if (files.length === 0) return null;
        try {
            const pdf = await PDFDocument.create();

            for (const fileItem of files) {
                const imageBytes = await fileItem.file.arrayBuffer();
                let image;
                const name = fileItem.name.toLowerCase();
                if (name.endsWith(".png")) {
                    image = await pdf.embedPng(new Uint8Array(imageBytes));
                } else {
                    image = await pdf.embedJpg(new Uint8Array(imageBytes));
                }
                const page = pdf.addPage([image.width, image.height]);
                page.drawImage(image, {
                    x: 0, y: 0,
                    width: image.width,
                    height: image.height,
                });
            }

            const bytes = await pdf.save();
            const out = new Uint8Array(bytes);
            return new Blob([out], { type: "application/pdf" });
        } catch (error) {
            console.error("JPG to PDF failed:", error);
            return null;
        }
    };

    return (
        <ToolLayout
            title="JPG to PDF"
            description="Convert images to a PDF document."
            icon={Image}
            color="text-purple-500"
            bgColor="bg-purple-50"
        >
            <div className="space-y-6">
                <FileUploadZone
                    accept={{ "image/*": [".jpg", ".jpeg", ".png"] }}
                    multiple={true}
                    label="Drop images here"
                    description="Upload JPG or PNG files to convert"
                />
                {files.length > 0 && (
                    <ProcessButton
                        onProcess={handleConvert}
                        label={`Convert ${files.length} image${files.length > 1 ? "s" : ""} to PDF`}
                        processingLabel="Converting..."
                        outputFilename="images.pdf"
                    />
                )}
            </div>
        </ToolLayout>
    );
}
