import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadataWithOverrides } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadataWithOverrides({
    title: "How to Merge PDF Online Free - Step-by-Step Guide",
    description: "Learn how to merge PDF online free with secure processing and clean output. Step-by-step guide with tips for quality, speed, and team workflow.",
    path: "/how-to-merge-pdf-online-free",
  });
}

export default function HowToMergePdfOnlineFreePage() {
  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold">How to Merge PDF Online Free</h1>
      <p className="mt-4 text-slate-700">
        Use this quick workflow to combine files securely and export a clean merged PDF without watermark.
      </p>
      <ol className="mt-6 list-decimal space-y-2 pl-5 text-slate-700">
        <li>Upload all PDF files you want to combine.</li>
        <li>Arrange document order before processing.</li>
        <li>Click merge and wait for processing to complete.</li>
        <li>Download the merged output and verify page sequence.</li>
      </ol>
      <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-5">
        <p className="font-semibold">Start now:</p>
        <Link href="/merge-pdf" className="mt-2 inline-block rounded-lg bg-slate-900 px-4 py-2 text-white">
          Merge PDF
        </Link>
      </div>
    </main>
  );
}

