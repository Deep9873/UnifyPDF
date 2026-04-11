import type { ReactNode } from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { JsonLd } from "@/components/seo/json-ld";
import { absoluteUrl } from "@/lib/seo/metadata";
import { buildBreadcrumbJsonLd, buildFaqJsonLd } from "@/lib/seo/jsonld";
import type { ContentSection, FaqItem, InternalLinkItem, SupportChannel } from "@/lib/content/types";

type LongFormInfoPageProps = {
  title: string;
  path: string;
  summary: string;
  intro: string;
  sections: ContentSection[];
  faqs?: FaqItem[];
  internalLinks?: InternalLinkItem[];
  supportChannels?: SupportChannel[];
  conclusion?: string;
  children?: ReactNode;
};

export function LongFormInfoPage({
  title,
  path,
  summary,
  intro,
  sections,
  faqs = [],
  internalLinks = [],
  supportChannels = [],
  conclusion,
  children,
}: LongFormInfoPageProps) {
  return (
    <main className="min-h-screen bg-white">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", item: absoluteUrl("/") },
          { name: title, item: absoluteUrl(path) },
        ])}
      />
      {faqs.length > 0 ? <JsonLd data={buildFaqJsonLd(faqs)} /> : null}
      <Navbar />
      <article className="mx-auto max-w-5xl px-4 pb-16 pt-28 sm:px-6 lg:px-8">
        <p className="text-xs font-black uppercase tracking-[0.24em] text-slate-400">AI Summary</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">{title}</h1>
        <p className="mt-4 rounded-3xl border border-slate-200 bg-slate-50 p-6 text-base leading-7 text-slate-700">
          {summary}
        </p>

        <section className="mt-8 space-y-4 text-slate-700">
          <h2 className="text-2xl font-bold text-slate-900">What this page covers</h2>
          <p>{intro}</p>
        </section>

        {supportChannels.length > 0 ? (
          <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-2xl font-bold text-slate-900">Support channels</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {supportChannels.map((item) => (
                <div key={`${item.label}-${item.value}`} className="rounded-2xl border border-slate-200 p-4">
                  <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">{item.label}</p>
                  {item.href ? (
                    <Link href={item.href} className="mt-2 block text-base font-semibold text-slate-900 underline-offset-4 hover:underline">
                      {item.value}
                    </Link>
                  ) : (
                    <p className="mt-2 text-base font-semibold text-slate-900">{item.value}</p>
                  )}
                  <p className="mt-2 text-sm leading-6 text-slate-600">{item.description}</p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {children ? <div className="mt-8">{children}</div> : null}

        <div className="mt-10 space-y-10">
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

        {faqs.length > 0 ? (
          <section className="mt-10">
            <h2 className="text-2xl font-bold text-slate-900">Frequently asked questions</h2>
            <div className="mt-4 space-y-3">
              {faqs.map((item) => (
                <details key={item.question} className="rounded-2xl border border-slate-200 p-4">
                  <summary className="cursor-pointer font-semibold text-slate-900">{item.question}</summary>
                  <p className="mt-2 text-slate-700">{item.answer}</p>
                </details>
              ))}
            </div>
          </section>
        ) : null}

        {internalLinks.length > 0 ? (
          <section className="mt-10">
            <h2 className="text-2xl font-bold text-slate-900">Related pages</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {internalLinks.map((link) => (
                <Link key={link.href} href={link.href} className="rounded-2xl border border-slate-200 p-4 transition hover:border-slate-400">
                  <p className="font-semibold text-slate-900">{link.label}</p>
                  {link.description ? <p className="mt-1 text-sm text-slate-600">{link.description}</p> : null}
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {conclusion ? (
          <section className="mt-10 rounded-3xl border border-slate-200 bg-slate-50 p-6">
            <h2 className="text-2xl font-bold text-slate-900">Closing note</h2>
            <p className="mt-3 text-slate-700">{conclusion}</p>
          </section>
        ) : null}
      </article>
      <Footer />
    </main>
  );
}
