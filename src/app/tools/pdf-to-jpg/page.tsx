"use client";

import { Image as ImageIcon } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { useFileStore } from "@/lib/store";
import { useEffect } from "react";

export default function PdfToJpgPage() {
    const { files } = useFileStore();

    // Load pdfjs from CDN to avoid webpack canvas issues
    useEffect(() => {
        const script = document.createElement("script");
        script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
        script.async = true;
        document.head.appendChild(script);
        return () => {
            if (document.head.contains(script)) document.head.removeChild(script);
        };
    }, []);

    const handleConvert = async (): Promise<Blob | null> => {
        if (files.length === 0) return null;
        try {
            const arrayBuffer = await files[0].file.arrayBuffer();

            let pdfjsLib = (window as any).pdfjsLib;
            if (!pdfjsLib) throw new Error("PDF.js loading...");

            pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

            const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

            // For now, let's just convert the FIRST page to JPG
            const page = await pdf.getPage(1);
            const viewport = page.getViewport({ scale: 2.0 });

            const canvas = document.createElement("canvas");
            const ctx = canvas.getContext("2d")!;
            canvas.width = viewport.width;
            canvas.height = viewport.height;

            await page.render({ canvasContext: ctx, viewport }).promise;

            return new Promise<Blob | null>((resolve) => {
                canvas.toBlob((blob) => resolve(blob), "image/jpeg", 0.9);
            });
        } catch (error) {
            console.error("PDF to JPG failed:", error);
            return null;
        }
    };

    return (
        <ToolLayout
            title="PDF to JPG"
            description="Convert PDF pages into high-resolution JPG images instantly in your browser."
            icon={ImageIcon}
            color="text-yellow-500"
            bgColor="bg-yellow-50"
        >
            <div className="space-y-6">
                <FileUploadZone multiple={false} maxFiles={1} label="Drop your PDF here" description="Fastest browser-based conversion" />
                {files.length > 0 && (
                    <div className="space-y-4">
                        <div className="p-4 rounded-xl bg-primary-50 border border-primary-100 text-sm text-primary-600">
                            Currently converting the first page. Full document conversion coming soon!
                        </div>
                        <ProcessButton
                            onProcess={handleConvert}
                            label="Convert to JPG"
                            processingLabel="Rendering PDF..."
                            outputFilename={`${files[0].name.split('.')[0]}.jpg`}
                        />
                    </div>
                )}
            </div>
        </ToolLayout>
    );
}
