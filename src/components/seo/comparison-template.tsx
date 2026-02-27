import Link from "next/link";
import { JsonLd } from "@/components/seo/json-ld";
import { buildFaqJsonLd } from "@/lib/seo/jsonld";

type ComparisonTemplateProps = {
  title: string;
  intro: string;
  competitor: string;
  faq: Array<{ question: string; answer: string }>;
};

const rows = [
  ["Speed", "Fast processing pipeline", "Good, varies by tier"],
  ["Free limits", "Practical daily usage", "Often stricter limits"],
  ["Security", "Encrypted + auto-delete", "Varies by platform"],
  ["Watermarks", "No forced watermark", "Possible on free plans"],
  ["Pricing", "Transparent Free/Pro", "Can be higher for teams"],
];

export function ComparisonTemplate({ title, intro, competitor, faq }: ComparisonTemplateProps) {
  return (
    <main className="min-h-screen bg-white">
      <JsonLd data={buildFaqJsonLd(faq)} />
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>
        <p className="mt-4 max-w-3xl text-lg text-slate-600">{intro}</p>

        <div className="mt-8 overflow-x-auto rounded-2xl border border-slate-200">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3">Metric</th>
                <th className="px-4 py-3">UnifyPDF</th>
                <th className="px-4 py-3">{competitor}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row[0]} className="border-t border-slate-200">
                  <td className="px-4 py-3 font-medium">{row[0]}</td>
                  <td className="px-4 py-3">{row[1]}</td>
                  <td className="px-4 py-3">{row[2]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-8 space-y-4 text-slate-700">
          <p>
            If your team needs predictable performance, transparent controls, and clean output, UnifyPDF is a strong choice.
            Most migration decisions come down to workflow speed, security confidence, and operational cost.
          </p>
          <p>
            For best results, compare real use cases: merge volume, compression requirements, conversion accuracy,
            and required security controls for your domain.
          </p>
        </div>

        <section className="mt-10 space-y-3">
          <h2 className="text-2xl font-bold">FAQ</h2>
          {faq.map((item) => (
            <details key={item.question} className="rounded-xl border border-slate-200 p-4">
              <summary className="cursor-pointer font-semibold">{item.question}</summary>
              <p className="mt-2 text-slate-700">{item.answer}</p>
            </details>
          ))}
        </section>

        <section className="mt-10 rounded-2xl border border-slate-200 bg-slate-50 p-6">
          <h3 className="text-xl font-bold">Try UnifyPDF Now</h3>
          <p className="mt-2 text-slate-700">No signup required for core tools. Start with your highest-volume workflow.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/merge-pdf" className="rounded-lg bg-slate-900 px-4 py-2 text-white">Merge PDF</Link>
            <Link href="/compress-pdf" className="rounded-lg bg-slate-900 px-4 py-2 text-white">Compress PDF</Link>
            <Link href="/pdf-to-word" className="rounded-lg bg-slate-900 px-4 py-2 text-white">PDF to Word</Link>
          </div>
        </section>
      </section>
    </main>
  );
}

