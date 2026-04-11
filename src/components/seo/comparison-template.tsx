import Link from "next/link";
import { JsonLd } from "@/components/seo/json-ld";
import { buildFaqJsonLd } from "@/lib/seo/jsonld";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

type ComparisonTemplateProps = {
  title: string;
  intro: string;
  competitor: string;
  faq: Array<{ question: string; answer: string }>;
  rows?: Array<[string, string, string]>;
  sections?: Array<{ heading: string; paragraphs: string[] }>;
  links?: Array<{ href: string; label: string; description: string }>;
};

const defaultRows: Array<[string, string, string]> = [
  ["Speed", "Fast processing pipeline", "Good, varies by tier"],
  ["Free limits", "Practical daily usage", "Often stricter limits"],
  ["Security", "Encrypted + auto-delete", "Varies by platform"],
  ["Watermarks", "No forced watermark", "Possible on free plans"],
  ["Pricing", "Transparent Free/Pro", "Can be higher for teams"],
];

const defaultSections = [
  {
    heading: "How to compare PDF platforms properly",
    paragraphs: [
      "Start with the workflows you repeat every week, not the longest feature list. Most real buying decisions come down to output quality, queue speed, upload limits, and how easy the platform is to explain to the next teammate.",
      "For honest evaluation, test the same files across merge, compress, and one conversion workflow. That reveals far more than a marketing landing page ever will.",
    ],
  },
  {
    heading: "Where UnifyPDF usually wins",
    paragraphs: [
      "UnifyPDF is strongest when you need short, practical browser workflows with fewer clicks and clearer task boundaries. That matters most for teams who repeat document work all day rather than occasional one-off users.",
      "The platform is also easier to standardize internally when your goal is one clean tool stack instead of several overlapping utilities.",
    ],
  },
];

const defaultLinks = [
  { href: "/merge-pdf", label: "Merge PDF", description: "For combining contracts, appendices, and reports into one file." },
  { href: "/compress-pdf", label: "Compress PDF", description: "For shrinking files without breaking readability." },
  { href: "/pdf-to-word", label: "PDF to Word", description: "For editable drafts and text-heavy document revisions." },
];

export function ComparisonTemplate({
  title,
  intro,
  competitor,
  faq,
  rows = defaultRows,
  sections = defaultSections,
  links = defaultLinks,
}: ComparisonTemplateProps) {
  return (
    <main className="min-h-screen bg-white">
      <JsonLd data={buildFaqJsonLd(faq)} />
      <Navbar />
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-28 sm:px-6 lg:px-8">
        <p className="text-xs font-black uppercase tracking-[0.24em] text-slate-400">AI Summary</p>
        <h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>
        <p className="mt-4 max-w-3xl rounded-2xl border border-slate-200 bg-slate-50 p-5 text-lg text-slate-600">{intro}</p>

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

        <div className="mt-10 space-y-8">
          {sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-2xl font-bold text-slate-900">{section.heading}</h2>
              <div className="mt-4 space-y-4 text-slate-700">
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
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
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-slate-400">
                <p className="font-semibold text-slate-900">{link.label}</p>
                <p className="mt-1 text-sm text-slate-600">{link.description}</p>
              </Link>
            ))}
          </div>
        </section>
      </section>
      <Footer />
    </main>
  );
}
