import type { Metadata } from "next";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { ToolsGrid } from "./tools-grid";
import { buildMetadataWithOverrides } from "@/lib/seo/metadata";
import { getEnabledPublicToolIds } from "@/lib/public-tool-catalog";

export async function generateMetadata(): Promise<Metadata> {
    const enabledToolIds = await getEnabledPublicToolIds();
    return buildMetadataWithOverrides({
        title: "All PDF Tools - UnifyPDF",
        description: `Browse all ${enabledToolIds.length}+ free online PDF tools. Merge, split, compress, convert, secure, edit, and CAD-ready workflows.`,
        path: "/tools",
    });
}

export default function ToolsPage() {
    return (
        <main className="min-h-screen">
            <Navbar />
            <div className="pt-24 pb-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-12">
                        <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-4">
                            All PDF <span className="gradient-text">Tools</span>
                        </h1>
                        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                            Everything you need to work with PDFs in one place. Select a tool to get started.
                        </p>
                    </div>
                    <ToolsGrid />
                </div>
            </div>
            <Footer />
        </main>
    );
}
