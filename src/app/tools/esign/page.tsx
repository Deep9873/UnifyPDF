"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { PenTool, Type, Upload as UploadIcon, Trash2, Move, Palette, Maximize } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { PDFPreview } from "@/components/tools/pdf-preview";
import { useFileStore } from "@/lib/store";
import { PDFDocument, rgb } from "pdf-lib";
import { cn } from "@/lib/utils";

type SignMode = "draw" | "type" | "upload";

const SIGN_COLORS = [
    { name: "Black", value: "#000000", rgb: [0, 0, 0] },
    { name: "Blue", value: "#0000ff", rgb: [0, 0, 1] },
    { name: "Red", value: "#ff0000", rgb: [1, 0, 0] },
];

export default function ESignPage() {
    const { files, activeIndex } = useFileStore();
    const [mode, setMode] = useState<SignMode>("draw");
    const [typedSig, setTypedSig] = useState("");
    const [signatureImage, setSignatureImage] = useState<string | null>(null);
    const [sigColor, setSigColor] = useState(SIGN_COLORS[0]);
    const [sigSize, setSigSize] = useState(200);
    const [sigPos, setSigPos] = useState({ x: 0.7, y: 0.1 }); // Percentage from bottom-left
    const [previewPage, setPreviewPage] = useState(1);
    const [isDraggingSig, setIsDraggingSig] = useState(false);

    // Canvas for drawing
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const previewContainerRef = useRef<HTMLDivElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);

    useEffect(() => {
        if (files.length > 0 && files[activeIndex]) {
            setPreviewPage(1);
        }
    }, [activeIndex, files]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.strokeStyle = sigColor.value;
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
    }, [mode, sigColor]);

    const startDraw = (e: React.MouseEvent | React.TouchEvent) => {
        setIsDrawing(true);
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const rect = canvas.getBoundingClientRect();
        const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
        const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
        ctx.beginPath();
        ctx.moveTo(clientX - rect.left, clientY - rect.top);
    };

    const draw = (e: React.MouseEvent | React.TouchEvent) => {
        if (!isDrawing) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const rect = canvas.getBoundingClientRect();
        const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
        const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
        ctx.lineTo(clientX - rect.left, clientY - rect.top);
        ctx.stroke();
    };

    const stopDraw = () => {
        setIsDrawing(false);
        const canvas = canvasRef.current;
        if (canvas) {
            setSignatureImage(canvas.toDataURL("image/png"));
        }
    };

    const clearCanvas = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        setSignatureImage(null);
    };

    // Signature Dragging on Preview
    const handleSigMouseDown = (e: React.MouseEvent) => {
        if (!previewContainerRef.current) return;
        const canvas = previewContainerRef.current.querySelector('canvas');
        if (!canvas) return;

        const canvasRect = canvas.getBoundingClientRect();
        setIsDraggingSig(true);

        const onMouseMove = (moveEvent: MouseEvent) => {
            const currentX = (moveEvent.clientX - canvasRect.left) / canvasRect.width;
            const currentY = (moveEvent.clientY - canvasRect.top) / canvasRect.height;

            // Constrain within bounds
            const x = Math.max(0, Math.min(0.95, currentX));
            const y = Math.max(0, Math.min(1, currentY));

            setSigPos({ x, y: 1 - y }); // Convert to bottom-left origin for PDF
        };

        const onMouseUp = () => {
            setIsDraggingSig(false);
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
        };

        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
    };

    // Custom draw on PDF preview
    const handleCustomDraw = useCallback((ctx: CanvasRenderingContext2D, width: number, height: number, pageIndex: number) => {
        if (!signatureImage && (mode !== "type" || !typedSig)) return;
        if (pageIndex !== previewPage - 1) return;

        const x = width * sigPos.x;
        const y = height * (1 - sigPos.y); // Canvas is top-down
        const s = sigSize * 1.0; // Scale factor for preview

        ctx.save();
        if (mode === "type" && typedSig) {
            ctx.font = `italic bold ${s * 0.3}px serif`;
            ctx.fillStyle = sigColor.value;
            ctx.fillText(typedSig, x, y);
        } else if (signatureImage) {
            const img = new Image();
            img.src = signatureImage;
            if (img.complete) {
                const imgHeight = (img.height / img.width) * s;
                ctx.drawImage(img, x, y - imgHeight, s, imgHeight);
            }
        }
        ctx.restore();
    }, [mode, typedSig, signatureImage, sigPos, sigSize, sigColor, previewPage]);

    const handleSign = async (): Promise<Blob | null> => {
        if (files.length === 0 || !files[activeIndex]) return null;
        try {
            const arrayBuffer = await files[activeIndex].file.arrayBuffer();
            const pdf = await PDFDocument.load(arrayBuffer);
            const pages = pdf.getPages();
            const page = pages[previewPage - 1] || pages[pages.length - 1];
            const { width, height } = page.getSize();
            const [r, g, b] = sigColor.rgb;

            if ((mode === "draw" || mode === "upload") && signatureImage) {
                const pngBytes = await fetch(signatureImage).then((r) => r.arrayBuffer());
                const pngImage = await pdf.embedPng(new Uint8Array(pngBytes));
                const sigWidth = sigSize;
                const sigHeight = (pngImage.height / pngImage.width) * sigWidth;
                page.drawImage(pngImage, {
                    x: width * sigPos.x,
                    y: height * sigPos.y,
                    width: sigWidth,
                    height: sigHeight,
                });
            } else if (mode === "type" && typedSig) {
                const { StandardFonts } = await import("pdf-lib");
                const font = await pdf.embedFont(StandardFonts.TimesRomanItalic);
                page.drawText(typedSig, {
                    x: width * sigPos.x,
                    y: height * sigPos.y,
                    size: sigSize * 0.4,
                    font,
                    color: rgb(r, g, b),
                });
            }

            const bytes = await pdf.save();
            return new Blob([bytes] as any, { type: "application/pdf" });
        } catch (error) {
            console.error("Sign failed:", error);
            return null;
        }
    };

    return (
        <ToolLayout
            title="eSign PDF"
            description="Add your securely drawn, typed, or uploaded signature to any page. Drag signature on preview to reposition."
            icon={PenTool}
            color="text-fuchsia-500"
            bgColor="bg-fuchsia-50"
        >
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.5fr] gap-8">
                <div className="space-y-6">
                    <FileUploadZone multiple={false} maxFiles={1} label="Drop PDF here" description="Add your signature below" />

                    {files.length > 0 && (
                        <div className="space-y-6 p-6 rounded-2xl bg-white border border-gray-100 shadow-sm animate-in fade-in slide-in-from-bottom-4">
                            <div className="flex bg-gray-50 p-1.5 rounded-2xl gap-1">
                                {[
                                    { id: "draw" as const, label: "Draw", icon: PenTool },
                                    { id: "type" as const, label: "Type", icon: Type },
                                    { id: "upload" as const, label: "Upload", icon: UploadIcon },
                                ].map((m) => (
                                    <button
                                        key={m.id}
                                        onClick={() => setMode(m.id)}
                                        className={cn(
                                            "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all",
                                            mode === m.id
                                                ? "bg-white text-primary-600 shadow-sm border border-gray-100"
                                                : "text-gray-400 hover:text-gray-600"
                                        )}
                                    >
                                        <m.icon className="w-3.5 h-3.5" />
                                        {m.label}
                                    </button>
                                ))}
                            </div>

                            {mode === "draw" && (
                                <div className="space-y-3">
                                    <div className="relative border-2 border-dashed border-gray-100 rounded-2xl overflow-hidden bg-gray-50 shadow-inner">
                                        <canvas
                                            ref={canvasRef}
                                            width={600}
                                            height={200}
                                            className="w-full h-40 cursor-crosshair"
                                            onMouseDown={startDraw}
                                            onMouseMove={draw}
                                            onMouseUp={stopDraw}
                                            onMouseLeave={stopDraw}
                                            onTouchStart={startDraw}
                                            onTouchMove={draw}
                                            onTouchEnd={stopDraw}
                                        />
                                        <button
                                            onClick={clearCanvas}
                                            className="absolute top-2 right-2 p-2 rounded-xl bg-white text-gray-400 hover:text-red-500 shadow-sm border border-gray-100 transition-colors"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                </div>
                            )}

                            {mode === "type" && (
                                <input
                                    type="text"
                                    value={typedSig}
                                    onChange={(e) => setTypedSig(e.target.value)}
                                    className="w-full px-4 py-8 rounded-2xl border border-gray-100 bg-gray-50 text-4xl font-serif italic text-center focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all placeholder:text-gray-300"
                                    placeholder="Your Name"
                                />
                            )}

                            {mode === "upload" && (
                                <div className="text-center p-10 border-2 border-dashed border-gray-100 rounded-2xl bg-gray-50">
                                    <label className="cursor-pointer group">
                                        <input
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) {
                                                    const reader = new FileReader();
                                                    reader.onload = () => setSignatureImage(reader.result as string);
                                                    reader.readAsDataURL(file);
                                                }
                                            }}
                                        />
                                        <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center mx-auto mb-3 shadow-sm border border-gray-100 group-hover:scale-110 transition-transform">
                                            <UploadIcon className="w-5 h-5 text-gray-400" />
                                        </div>
                                        <p className="text-xs font-bold text-gray-500 uppercase tracking-tight">Image/PNG</p>
                                    </label>
                                    {signatureImage && (
                                        <div className="mt-4 p-2 bg-white rounded-xl inline-block shadow-sm">
                                            <img src={signatureImage} alt="Signature" className="max-h-16" />
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Settings */}
                            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-100">
                                <div>
                                    <label className="block text-[10px] uppercase font-bold text-gray-400 mb-2 flex items-center gap-1.5">
                                        <Palette className="w-3.5 h-3.5" /> Color
                                    </label>
                                    <div className="flex gap-2">
                                        {SIGN_COLORS.map(c => (
                                            <button
                                                key={c.name}
                                                onClick={() => setSigColor(c)}
                                                className={cn(
                                                    "w-7 h-7 rounded-full border-2 transition-all shadow-sm",
                                                    sigColor.value === c.value ? "border-primary-500 scale-110" : "border-transparent"
                                                )}
                                                style={{ backgroundColor: c.value }}
                                            />
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-[10px] uppercase font-bold text-gray-400 mb-2 flex items-center gap-1.5">
                                        <Maximize className="w-3.5 h-3.5" /> Size
                                    </label>
                                    <input
                                        type="range"
                                        min="50"
                                        max="500"
                                        value={sigSize}
                                        onChange={(e) => setSigSize(Number(e.target.value))}
                                        className="w-full accent-primary-500"
                                    />
                                </div>
                                <div className="col-span-2">
                                    <div className="p-4 rounded-xl bg-gray-50 border border-gray-100 flex items-center gap-3">
                                        <Move className="w-4 h-4 text-primary-500" />
                                        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-tight">
                                            Reposition by dragging the signature directly on the preview
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <ProcessButton
                                onProcess={handleSign}
                                label={`Sign Page ${previewPage}`}
                                processingLabel="Applying signature..."
                                outputFilename="signed.pdf"
                                disabled={mode === "draw" ? !signatureImage : mode === "type" ? !typedSig : !signatureImage}
                            />
                        </div>
                    )}
                </div>

                <div className="relative">
                    <div className="sticky top-24">
                        <div
                            ref={previewContainerRef}
                            onMouseDown={handleSigMouseDown}
                            className={cn(
                                "cursor-grab active:cursor-grabbing rounded-2xl overflow-hidden border-4 transition-all",
                                isDraggingSig ? "border-primary-400 scale-[1.01] shadow-2xl" : "border-transparent"
                            )}
                        >
                            <PDFPreview
                                file={files[activeIndex]?.file}
                                pageNumber={previewPage}
                                customDraw={handleCustomDraw}
                            />
                        </div>
                        {files.length > 0 && (
                            <div className="mt-4 flex items-center justify-center gap-4">
                                <button
                                    onClick={() => setPreviewPage(Math.max(1, previewPage - 1))}
                                    disabled={previewPage === 1}
                                    className="p-2 rounded-full hover:bg-gray-100 disabled:opacity-20 transition-all font-bold text-gray-400"
                                >
                                    Prev
                                </button>
                                <div className="px-4 py-2 rounded-full bg-primary-50 border border-primary-100 text-[10px] font-black text-primary-600 uppercase tracking-widest">
                                    Page {previewPage}
                                </div>
                                <button
                                    onClick={() => setPreviewPage(previewPage + 1)}
                                    className="p-2 rounded-full hover:bg-gray-100 transition-all font-bold text-gray-400"
                                >
                                    Next
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </ToolLayout>
    );
}
