import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import type { ContentSection, FaqItem, InternalLinkItem } from "@/lib/content/types";

export function PersonaLanding({
  title,
  subtitle,
  bullets,
  workflowSteps,
  relatedLinks,
  useCases,
  sections = [],
  faqs = [],
  conclusion,
}: {
  title: string;
  subtitle: string;
  bullets: string[];
  workflowSteps?: string[];
  relatedLinks?: InternalLinkItem[];
  useCases?: string[];
  sections?: ContentSection[];
  faqs?: FaqItem[];
  conclusion?: string;
}) {
  const steps = workflowSteps || [
    "Start with the document task that repeats most often for your team.",
    "Choose the shortest workflow that keeps output quality reliable.",
    "Standardize the same path across the team so the next file is easier than the last.",
  ];
  const links = relatedLinks || [
    { href: "/merge-pdf", label: "Merge PDF", description: "Build one clean document from multiple sources." },
    { href: "/compress-pdf", label: "Compress PDF", description: "Make uploads and email handoffs easier." },
    { href: "/esign-pdf", label: "eSign PDF", description: "Complete approvals and signatures faster." },
  ];
  const cases = useCases || bullets;

  return (
    <main className="min-h-screen bg-white">
      <Navbar />
      <section className="mx-auto max-w-5xl px-4 pb-16 pt-28 sm:px-6 lg:px-8">
        <p className="text-xs font-black uppercase tracking-[0.24em] text-slate-400">AI Summary</p>
        <h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>
        <p className="mt-4 max-w-3xl rounded-2xl border border-slate-200 bg-slate-50 p-5 text-lg text-slate-600">{subtitle}</p>

        <section className="mt-8">
          <h2 className="text-2xl font-bold text-slate-900">Why this audience page matters</h2>
          <ul className="mt-4 space-y-3 text-slate-700">
            {bullets.map((item) => (
              <li key={item} className="rounded-xl border border-slate-200 p-4">
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-bold text-slate-900">Recommended workflow</h2>
          <ol className="mt-4 list-decimal space-y-3 pl-5 text-slate-700">
            {steps.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
        </section>

        {sections.length ? (
          <div className="mt-10 space-y-8">
            {sections.map((section) => (
              <section key={section.heading}>
                <h2 className="text-2xl font-bold text-slate-900">{section.heading}</h2>
                <div className="mt-4 space-y-4 text-slate-700">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                  {section.bullets?.length ? (
                    <ul className="list-disc space-y-2 pl-5">
                      {section.bullets.map((bullet) => (
                        <li key={bullet}>{bullet}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </section>
            ))}
          </div>
        ) : null}

        <section className="mt-10">
          <h2 className="text-2xl font-bold text-slate-900">Common use cases</h2>
          <ul className="mt-4 space-y-3 text-slate-700">
            {cases.map((item) => (
              <li key={item} className="rounded-xl border border-slate-200 p-4">
                {item}
              </li>
            ))}
          </ul>
        </section>

        {faqs.length ? (
          <section className="mt-10 space-y-3">
            <h2 className="text-2xl font-bold text-slate-900">Frequently asked questions</h2>
            {faqs.map((item) => (
              <details key={item.question} className="rounded-xl border border-slate-200 p-4">
                <summary className="cursor-pointer font-semibold text-slate-900">{item.question}</summary>
                <p className="mt-2 text-slate-700">{item.answer}</p>
              </details>
            ))}
          </section>
        ) : null}

        <section className="mt-10">
          <h2 className="text-2xl font-bold text-slate-900">Related tools</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {links.map((item) => (
              <Link key={item.href} href={item.href} className="rounded-xl border border-slate-200 p-4 transition hover:border-slate-400">
                <p className="font-semibold text-slate-900">{item.label}</p>
                <p className="mt-1 text-sm text-slate-600">{item.description}</p>
              </Link>
            ))}
          </div>
        </section>

        {conclusion ? (
          <section className="mt-10 rounded-2xl border border-slate-200 bg-slate-50 p-6">
            <h2 className="text-2xl font-bold text-slate-900">Conclusion</h2>
            <p className="mt-3 text-slate-700">{conclusion}</p>
          </section>
        ) : null}

        <div className="mt-8 flex flex-wrap gap-3">
          {links.slice(0, 3).map((item) => (
            <Link key={item.href} href={item.href} className="rounded-lg bg-slate-900 px-4 py-2 text-white">
              {item.label}
            </Link>
          ))}
        </div>
      </section>
      <Footer />
    </main>
  );
}
