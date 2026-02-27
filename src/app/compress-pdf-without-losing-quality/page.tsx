import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadataWithOverrides } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadataWithOverrides({
    title: "Compress PDF Without Losing Quality - Practical Guide",
    description: "Compress PDF without losing quality using target-size strategy and tuned presets. Learn how to balance readability and output size for real workflows.",
    path: "/compress-pdf-without-losing-quality",
  });
}

export default function CompressPdfWithoutLosingQualityPage() {
  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold">Compress PDF Without Losing Quality</h1>
      <p className="mt-4 text-slate-700">
        The best approach is target-size compression with validation after export. Start with balanced mode, then fine-tune using target KB.
      </p>
      <ul className="mt-6 list-disc space-y-2 pl-5 text-slate-700">
        <li>Use Recommended mode for everyday documents.</li>
        <li>Use Extreme mode for strict upload size limits.</li>
        <li>Set target KB when exact portal requirements exist.</li>
        <li>Review text readability and image clarity before sharing.</li>
      </ul>
      <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-5">
        <p className="font-semibold">Run compression now:</p>
        <Link href="/compress-pdf" className="mt-2 inline-block rounded-lg bg-slate-900 px-4 py-2 text-white">
          Compress PDF
        </Link>
      </div>
    </main>
  );
}

