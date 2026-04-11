import Link from "next/link";
import { JsonLd } from "@/components/seo/json-ld";
import { buildBreadcrumbJsonLd, buildFaqJsonLd } from "@/lib/seo/jsonld";
import { absoluteUrl } from "@/lib/seo/metadata";
import type { ContentLandingPage } from "@/lib/seo/content-pages";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

export function ContentLandingTemplate({ page }: { page: ContentLandingPage }) {
  const breadcrumbs = [
    { name: "Home", item: absoluteUrl("/") },
    { name: page.h1, item: absoluteUrl(`/${page.slug}`) },
  ];

  return (
    <main className="min-h-screen bg-white">
      <JsonLd data={buildBreadcrumbJsonLd(breadcrumbs)} />
      <JsonLd data={buildFaqJsonLd(page.faqs)} />
      <Navbar />

      <article className="mx-auto max-w-5xl px-4 pb-16 pt-28 sm:px-6 lg:px-8">
        <p className="text-xs font-black uppercase tracking-[0.24em] text-slate-400">AI Summary</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">{page.h1}</h1>
        <p className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 text-base leading-7 text-slate-700">
          {page.summary}
        </p>

        <section className="mt-8 space-y-4 text-slate-700">
          <h2 className="text-2xl font-bold text-slate-900">Why this workflow matters</h2>
          <p>{page.intro}</p>
          <p>{page.description}</p>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-bold text-slate-900">Step-by-step</h2>
          <ol className="mt-4 list-decimal space-y-3 pl-5 text-slate-700">
            {page.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>

        <section className="mt-10 grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 p-6">
            <h2 className="text-2xl font-bold text-slate-900">Benefits</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-slate-700">
              {page.benefits.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-slate-200 p-6">
            <h2 className="text-2xl font-bold text-slate-900">Use cases</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-slate-700">
              {page.useCases.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-bold text-slate-900">Internal links to keep exploring</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {page.internalLinks.map((link) => (
              <Link key={link.href} href={link.href} className="rounded-2xl border border-slate-200 p-4 transition hover:border-slate-400">
                <p className="font-semibold text-slate-900">{link.label}</p>
                <p className="mt-1 text-sm text-slate-600">Open the related canonical page</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-2xl font-bold text-slate-900">FAQs</h2>
          <div className="mt-4 space-y-3">
            {page.faqs.map((item) => (
              <details key={item.question} className="rounded-2xl border border-slate-200 p-4">
                <summary className="cursor-pointer font-semibold text-slate-900">{item.question}</summary>
                <p className="mt-2 text-slate-700">{item.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mt-10 rounded-2xl border border-slate-200 bg-slate-50 p-6">
          <h2 className="text-2xl font-bold text-slate-900">Conclusion</h2>
          <p className="mt-3 text-slate-700">
            Choose the PDF workflow that reduces repeated friction, keeps output clean, and is easy to explain to the next person on your team. That is usually the one people keep using.
          </p>
        </section>
      </article>
      <Footer />
    </main>
  );
}
