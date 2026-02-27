"use client";

import { useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import { ToolLayout } from "@/components/tools/tool-layout";
import { FileUploadZone } from "@/components/ui/file-upload-zone";
import { ProcessButton } from "@/components/tools/process-button";
import { PDFPreview } from "@/components/tools/pdf-preview";
import { useFileStore } from "@/lib/store";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { cn } from "@/lib/utils";

export default function ExcelToPdfPage() {
    const { files, activeIndex } = useFileStore();

    const handleConvert = async (options?: {
        priority?: boolean;
        fileOverride?: { file: File; name: string; size: number };
    }): Promise<Blob | null> => {
        const sourceFile = options?.fileOverride?.file || files[activeIndex]?.file;
        if (!sourceFile) return null;
        try {
            const XLSX: any = await import("xlsx");
            const arrayBuffer = await sourceFile.arrayBuffer();
            const workbook = XLSX.read(arrayBuffer);

            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];

            const pdf = await PDFDocument.create();
            const font = await pdf.embedFont(StandardFonts.Helvetica);
            const boldFont = await pdf.embedFont(StandardFonts.HelveticaBold);

            // Dynamically calculate column widths based on longest content
            const colCount = jsonData[0]?.length || 0;
            const colWidths = new Array(colCount).fill(50); // Min width 50

            jsonData.forEach(row => {
                row.forEach((cell, i) => {
                    const length = String(cell || "").length * 6; // Rough char width
                    if (length > colWidths[i]) colWidths[i] = Math.min(length, 200); // Max width 200
                });
            });

            const totalWidthRequired = colWidths.reduce((a, b) => a + b, 0) + 100;
            const pageWidth = Math.max(841.89, totalWidthRequired); // A4 Landscape or larger if needed
            let page = pdf.addPage([pageWidth, 595.28]);
            const { height } = page.getSize();

            let y = height - 50;
            const x = 50;

            // Draw Header
            if (jsonData[0]) {
                let currentX = x;
                jsonData[0].forEach((cell, i) => {
                    page.drawText(String(cell || ""), {
                        x: currentX,
                        y,
                        size: 10,
                        font: boldFont,
                    });
                    currentX += colWidths[i];
                });
                y -= 25;
            }

            // Draw Rows
            for (let i = 1; i < Math.min(jsonData.length, 100); i++) {
                if (y < 50) {
                    page = pdf.addPage([pageWidth, 595.28]);
                    y = height - 50;
                }
                let currentX = x;
                jsonData[i].forEach((cell, j) => {
                    const text = String(cell || "");
                    page.drawText(text.length > 30 ? text.substring(0, 27) + "..." : text, {
                        x: currentX,
                        y,
                        size: 9,
                        font,
                    });
                    currentX += colWidths[j];
                });
                y -= 20;
            }

            const bytes = await pdf.save();
            return new Blob([bytes] as any, { type: "application/pdf" });
        } catch (error) {
            console.error("Excel to PDF failed:", error);
            return null;
        }
    };

    return (
        <ToolLayout
            title="Excel to PDF"
            description="Convert spreadsheets to clean, organized PDF tables automatically."
            icon={FileSpreadsheet}
            color="text-emerald-500"
            bgColor="bg-emerald-50"
        >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-6">
                    <FileUploadZone
                        accept={{
                            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
                            "application/vnd.ms-excel": [".xls"]
                        }}
                        multiple={true}
                        maxFiles={20}
                        label="Drop Excel file here"
                    />

                    {files.length > 0 && (
                        <div className="animate-in fade-in slide-in-from-bottom-4 space-y-6 p-6 rounded-2xl bg-white border border-gray-100 shadow-sm">
                            <ProcessButton
                                onProcess={handleConvert}
                                label="Convert to PDF"
                                processingLabel="Generating spreadsheet..."
                                outputFilename={`${files[activeIndex]?.name.split('.')[0]}.pdf`}
                                enableBulkProcessing
                            />
                        </div>
                    )}
                </div>

                <div className="relative">
                    <div className="sticky top-24">
                        <div className="rounded-2xl border border-gray-100 bg-white p-12 text-center space-y-4">
                            <div className="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mx-auto">
                                <FileSpreadsheet className="w-8 h-8 text-emerald-500" />
                            </div>
                            <h3 className="text-sm font-bold text-gray-900">Excel Preview Mode</h3>
                            <p className="text-xs text-gray-500 leading-relaxed">
                                Spreadsheets will be converted into organized PDF tables. Multi-sheet workbooks will use the first active tab.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </ToolLayout>
    );
}
