"use client";

import { useState, useCallback } from "react";
import { Droplets, Type, RotateCw, Type as FontIcon, LayoutGrid, Square, Palette } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { PDFPreview } from "@/components/tools/pdf-preview";
import { useFileStore } from "@/lib/store";
import { PDFDocument, rgb, StandardFonts, degrees } from "pdf-lib";
import { cn } from "@/lib/utils";

const FONTS = [
    { id: StandardFonts.Helvetica, name: "Sans Serif" },
    { id: StandardFonts.HelveticaBold, name: "Sans Serif Bold" },
    { id: StandardFonts.TimesRoman, name: "Serif" },
    { id: StandardFonts.Courier, name: "Monospace" },
];

const PRESET_COLORS = [
    { name: "Gray", value: "#808080", rgb: [0.5, 0.5, 0.5] },
    { name: "Red", value: "#ef4444", rgb: [0.93, 0.26, 0.26] },
    { name: "Blue", value: "#3b82f6", rgb: [0.23, 0.51, 0.96] },
    { name: "Green", value: "#22c55e", rgb: [0.13, 0.77, 0.36] },
    { name: "Orange", value: "#f97316", rgb: [0.97, 0.45, 0.08] },
    { name: "Black", value: "#000000", rgb: [0, 0, 0] },
];

export default function WatermarkPage() {
    const { files, activeIndex } = useFileStore();
    const [text, setText] = useState("CONFIDENTIAL");
    const [opacity, setOpacity] = useState(0.65);
    const [fontSize, setFontSize] = useState(55);
    const [rotation, setRotation] = useState(-45);
    const [fontId, setFontId] = useState(StandardFonts.HelveticaBold);
    const [style, setStyle] = useState<"center" | "tiled">("center");
    const [color, setColor] = useState(PRESET_COLORS[0]);

    // Helper to convert hex to RGB for canvas
    const hexToRgba = (hex: string, op: number) => {
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        return `rgba(${r}, ${g}, ${b}, ${op})`;
    };

    // Callback for custom drawing on the PDF preview
    const handleCustomDraw = useCallback((context: CanvasRenderingContext2D, width: number, height: number) => {
        context.save();
        context.fillStyle = hexToRgba(color.value, opacity);
        context.textAlign = "center";
        context.textBaseline = "middle";

        if (style === "center") {
            context.font = `${fontSize * 0.8}px Arial`; // Sync scale with PDFPreview default
            context.translate(width / 2, height / 2);
            context.rotate((rotation * Math.PI) / 180);
            context.fillText(text, 0, 0);
        } else {
            const tSize = fontSize * 0.32;
            context.font = `${tSize}px Arial`;
            const stepX = 100;
            const stepY = 80;

            for (let x = 0; x < width + stepX; x += stepX) {
                for (let y = 0; y < height + stepY; y += stepY) {
                    context.save();
                    context.translate(x, y);
                    context.rotate((rotation * Math.PI) / 180);
                    context.fillText(text, 0, 0);
                    context.restore();
                }
            }
        }
        context.restore();
    }, [text, opacity, fontSize, rotation, style, color]);

    const handleWatermark = async (): Promise<Blob | null> => {
        if (files.length === 0 || !text.trim()) return null;
        try {
            const arrayBuffer = await files[activeIndex].file.arrayBuffer();
            const pdf = await PDFDocument.load(arrayBuffer);
            const font = await pdf.embedFont(fontId as any);
            const pages = pdf.getPages();
            const [r, g, b] = color.rgb;

            pages.forEach((page) => {
                const { width, height } = page.getSize();

                if (style === "center") {
                    const tWidth = font.widthOfTextAtSize(text, fontSize);
                    page.drawText(text, {
                        x: (width - tWidth) / 2,
                        y: height / 2,
                        size: fontSize,
                        font,
                        color: rgb(r, g, b),
                        opacity,
                        rotate: degrees(rotation),
                    });
                } else {
                    const stepX = 150;
                    const stepY = 120;
                    const tSize = fontSize * 0.5;

                    for (let x = -50; x < width + 50; x += stepX) {
                        for (let y = -50; y < height + 50; y += stepY) {
                            page.drawText(text, {
                                x: x,
                                y: y,
                                size: tSize,
                                font,
                                color: rgb(r, g, b),
                                opacity: opacity * 0.7,
                                rotate: degrees(rotation),
                            });
                        }
                    }
                }
            });

            const bytes = await pdf.save();
            return new Blob([bytes] as any, { type: "application/pdf" });
        } catch (error) {
            console.error("Watermark failed:", error);
            return null;
        }
    };

    return (
        <ToolLayout
            title="Add Watermark"
            description="Add customizable text watermarks to your PDF documents."
            icon={Droplets}
            color="text-teal-500"
            bgColor="bg-teal-50"
        >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-6">
                    <FileUploadZone
                        multiple={false}
                        maxFiles={1}
                        label="Drop your PDF here"
                        description="Upload a PDF to see preview"
                    />

                    {files.length > 0 && (
                        <div className="space-y-6 p-6 rounded-2xl bg-white border border-gray-100 shadow-sm">
                            <div className="space-y-5">
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                                        <Type className="w-4 h-4" /> Watermark Text
                                    </label>
                                    <input
                                        type="text"
                                        value={text}
                                        onChange={(e) => setText(e.target.value)}
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                                        placeholder="CONFIDENTIAL"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                                        <Palette className="w-4 h-4" /> Text Color
                                    </label>
                                    <div className="flex flex-wrap gap-2">
                                        {PRESET_COLORS.map((c) => (
                                            <button
                                                key={c.name}
                                                onClick={() => setColor(c)}
                                                className={cn(
                                                    "w-8 h-8 rounded-full border-2 transition-all",
                                                    color.value === c.value ? "border-primary-500 scale-110" : "border-transparent text-transparent"
                                                )}
                                                style={{ backgroundColor: c.value }}
                                                title={c.name}
                                            />
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                                        <LayoutGrid className="w-4 h-4" /> Layout Style
                                    </label>
                                    <div className="grid grid-cols-2 gap-3">
                                        <button
                                            onClick={() => setStyle("center")}
                                            className={cn(
                                                "flex items-center justify-center gap-2 p-3 rounded-xl border transition-all text-sm font-medium",
                                                style === "center"
                                                    ? "bg-primary-50 border-primary-500 text-primary-600"
                                                    : "border-gray-100 hover:border-primary-200"
                                            )}
                                        >
                                            <Square className="w-4 h-4" /> Single Center
                                        </button>
                                        <button
                                            onClick={() => setStyle("tiled")}
                                            className={cn(
                                                "flex items-center justify-center gap-2 p-3 rounded-xl border transition-all text-sm font-medium",
                                                style === "tiled"
                                                    ? "bg-primary-50 border-primary-500 text-primary-600"
                                                    : "border-gray-100 hover:border-primary-200"
                                            )}
                                        >
                                            <LayoutGrid className="w-4 h-4" /> Tiled / Mosaic
                                        </button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                                            <FontIcon className="w-4 h-4" /> Font
                                        </label>
                                        <select
                                            value={fontId}
                                            onChange={(e) => setFontId(e.target.value as any)}
                                            className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm outline-none"
                                        >
                                            {FONTS.map(f => (
                                                <option key={f.id} value={f.id}>{f.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                                            <RotateCw className="w-4 h-4" /> Rotation
                                        </label>
                                        <div className="flex items-center gap-3">
                                            <input
                                                type="range"
                                                min="-180"
                                                max="180"
                                                step="5"
                                                value={rotation}
                                                onChange={(e) => setRotation(Number(e.target.value))}
                                                className="flex-1 accent-primary-500"
                                            />
                                            <span className="text-xs font-mono w-8">{rotation}{" deg"}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Opacity: {Math.round(opacity * 100)}%
                                        </label>
                                        <input
                                            type="range"
                                            min="0.05"
                                            max="1"
                                            step="0.05"
                                            value={opacity}
                                            onChange={(e) => setOpacity(Number(e.target.value))}
                                            className="w-full accent-primary-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                                            Size: {fontSize}px
                                        </label>
                                        <input
                                            type="range"
                                            min="10"
                                            max="150"
                                            step="5"
                                            value={fontSize}
                                            onChange={(e) => setFontSize(Number(e.target.value))}
                                            className="w-full accent-primary-500"
                                        />
                                    </div>
                                </div>
                            </div>

                            <ProcessButton
                                onProcess={handleWatermark}
                                label="Apply Watermark"
                                processingLabel="Processing..."
                                outputFilename={`${files[activeIndex]?.name.split('.')[0]}-watermarked.pdf`}
                            />
                        </div>
                    )}
                </div>

                <div className="relative">
                    <div className="sticky top-24">
                        <PDFPreview
                            file={files[activeIndex]?.file}
                            customDraw={handleCustomDraw}
                        />
                    </div>
                </div>
            </div>
        </ToolLayout>
    );
}

