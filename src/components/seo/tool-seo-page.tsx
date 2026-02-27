import Link from "next/link";
import { TOOL_SEO_ENTRIES, type ToolSeoEntry } from "@/lib/seo/config";
import { absoluteUrl } from "@/lib/seo/metadata";
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildHowToJsonLd,
  buildReviewJsonLd,
  buildSoftwareApplicationJsonLd,
} from "@/lib/seo/jsonld";
import { JsonLd } from "@/components/seo/json-ld";

function paragraph(tool: ToolSeoEntry, keywordVariant: string) {
  return `${keywordVariant} with UnifyPDF is designed for speed, privacy, and predictable output quality. ` +
    `Teams that previously depended on iLovePDF, Smallpdf, or Adobe Acrobat Online often move to UnifyPDF when they need a cleaner workflow without unnecessary friction. ` +
    `The platform focuses on practical controls, fast document processing, and straightforward exports for daily operations.`;
}

const comparisonRows = [
  ["Speed", "Fast queue and optimized processing", "Variable by plan and load"],
  ["File limits", "Higher practical limits per workflow", "More restrictive on free tiers"],
  ["Security", "Encrypted transfer + auto-delete", "Mixed retention policies"],
  ["No watermarks", "Clean output in common flows", "Watermarks on some free tools"],
  ["Pricing", "Transparent Free + Pro plans", "Higher total cost for similar use"],
  ["Processing time", "Designed for quick turnaround", "Can increase at peak usage"],
];

export function ToolSeoPage({ tool }: { tool: ToolSeoEntry }) {
  const relatedTools = TOOL_SEO_ENTRIES.filter((x) => x.slug !== tool.slug).slice(0, 6);
  const keywordHighlights = tool.keywords.slice(0, 14);

  const breadcrumbs = [
    { name: "Home", item: absoluteUrl("/") },
    { name: "Tools", item: absoluteUrl("/tools") },
    { name: tool.name, item: absoluteUrl(`/${tool.slug}`) },
  ];

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <JsonLd data={buildSoftwareApplicationJsonLd()} />
      <JsonLd data={buildFaqJsonLd(tool.faq)} />
      <JsonLd data={buildHowToJsonLd(tool)} />
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <JsonLd data={buildReviewJsonLd()} />

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <nav className="mb-5 text-sm text-slate-500">
          <Link href="/" className="hover:text-slate-900">Home</Link> - <Link href="/tools" className="hover:text-slate-900">Tools</Link> - {tool.name}
        </nav>

        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{tool.keyword} Online Free</h1>
        <p className="mt-4 max-w-3xl text-lg text-slate-600">{tool.description}</p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link href={tool.route} className="rounded-xl bg-[linear-gradient(to_right,#432371,#faae7b)] px-5 py-3 font-semibold text-white">
            {tool.name} Now
          </Link>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">No signup required</span>
          <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">Secure processing</span>
          <span className="rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">Fast output</span>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-2 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold">Most Searched Keywords for {tool.name}</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {keywordHighlights.map((keyword) => (
            <span
              key={keyword}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700"
            >
              {keyword}
            </span>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold">Why Choose UnifyPDF Over iLovePDF & Smallpdf?</h2>
        <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-200">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">UnifyPDF</th>
                <th className="px-4 py-3 font-semibold">Typical Alternative</th>
              </tr>
            </thead>
            <tbody>
              {comparisonRows.map((row) => (
                <tr key={row[0]} className="border-t border-slate-200">
                  <td className="px-4 py-3 font-medium">{row[0]}</td>
                  <td className="px-4 py-3">{row[1]}</td>
                  <td className="px-4 py-3">{row[2]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold">{tool.keyword}: Complete Guide and Use Cases</h2>
        <div className="mt-4 space-y-4 text-slate-700">
          {Array.from({ length: 8 }).map((_, i) => (
            <p key={i}>{paragraph(tool, tool.keywords[i % tool.keywords.length] || tool.keyword)}</p>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold">FAQ</h2>
        <div className="mt-4 space-y-3">
          {tool.faq.map((item) => (
            <details key={item.question} className="rounded-xl border border-slate-200 p-4">
              <summary className="cursor-pointer font-semibold">{item.question}</summary>
              <p className="mt-2 text-slate-700">{item.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <h2 className="text-xl font-bold">Trusted by Real Workflows</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 p-4 text-center">
            <p className="text-2xl font-extrabold text-slate-900">1.2M+</p>
            <p className="text-xs text-slate-600">Files processed</p>
          </div>
          <div className="rounded-xl border border-slate-200 p-4 text-center">
            <p className="text-2xl font-extrabold text-slate-900">99.9%</p>
            <p className="text-xs text-slate-600">Uptime target</p>
          </div>
          <div className="rounded-xl border border-slate-200 p-4 text-center">
            <p className="text-2xl font-extrabold text-slate-900">&lt; 15s</p>
            <p className="text-xs text-slate-600">Avg processing</p>
          </div>
          <div className="rounded-xl border border-slate-200 p-4 text-center">
            <p className="text-2xl font-extrabold text-slate-900">4.8/5</p>
            <p className="text-xs text-slate-600">User satisfaction</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
        <h2 className="text-xl font-bold">Related Tools</h2>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {relatedTools.map((item) => (
            <Link key={item.slug} href={`/${item.slug}`} className="rounded-xl border border-slate-200 p-4 hover:border-slate-400">
              <p className="font-semibold">{item.name}</p>
              <p className="text-sm text-slate-600">{item.shortAction}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
