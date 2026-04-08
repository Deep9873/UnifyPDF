import Link from "next/link";
import Image from "next/image";
import type { BlogEntry } from "@/lib/seo/blog";
import { JsonLd } from "@/components/seo/json-ld";
import { buildBreadcrumbJsonLd } from "@/lib/seo/jsonld";
import { absoluteUrl } from "@/lib/seo/metadata";

export function BlogTemplate({ post }: { post: BlogEntry }) {
  return (
    <main className="min-h-screen bg-white">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", item: absoluteUrl("/") },
          { name: "Blog", item: absoluteUrl("/blog") },
          { name: post.title, item: absoluteUrl(`/blog/${post.slug}`) },
        ])}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: post.title,
          description: post.description,
          author: { "@type": "Organization", name: "UnifyPDF" },
          publisher: { "@type": "Organization", name: "UnifyPDF" },
          mainEntityOfPage: absoluteUrl(`/blog/${post.slug}`),
          image: absoluteUrl(`/og/blog/${post.slug}`),
        }}
      />

      <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <nav className="mb-6 text-sm text-slate-500">
          <Link href="/">Home</Link> - <Link href="/blog">Blog</Link> - {post.title}
        </nav>
        <p className="text-xs font-black uppercase tracking-[0.24em] text-slate-400">AI Summary</p>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{post.title}</h1>
        <p className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 text-lg text-slate-600">{post.description}</p>

        <section className="mt-8 rounded-2xl border border-slate-200 p-5">
          <h2 className="text-lg font-bold">Table of Contents</h2>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-slate-700">
            {post.toc.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
        </section>

        <figure className="mt-8 overflow-hidden rounded-2xl border border-slate-200">
          <Image
            src="/logo.png"
            alt={`${post.title} cover visual`}
            width={1600}
            height={900}
            className="h-auto w-full object-cover"
            loading="lazy"
          />
        </figure>

        <div className="mt-8 space-y-10">
          {post.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-2xl font-bold">{section.heading}</h2>
              <div className="mt-3 space-y-4 text-slate-700">
                {section.paragraphs.map((p, i) => (
                  <p key={`${section.heading}-${i}`}>{p}</p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <section className="mt-10">
          <h2 className="text-2xl font-bold">Authoritative References</h2>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-slate-700">
            <li><a href="https://developers.google.com/search/docs/appearance/structured-data/faqpage" target="_blank" rel="noreferrer" className="underline">Google Search Central - FAQPage schema</a></li>
            <li><a href="https://web.dev/lcp/" target="_blank" rel="noreferrer" className="underline">web.dev - Core Web Vitals</a></li>
            <li><a href="https://schema.org/HowTo" target="_blank" rel="noreferrer" className="underline">Schema.org - HowTo</a></li>
          </ul>
        </section>

        <section className="mt-10 rounded-2xl border border-slate-200 bg-slate-50 p-6">
          <h3 className="text-xl font-bold">Try UnifyPDF Tools</h3>
          <p className="mt-2 text-slate-700">Run fast PDF workflows with secure processing and clean output.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/merge-pdf" className="rounded-lg bg-slate-900 px-4 py-2 text-white">Merge PDF</Link>
            <Link href="/compress-pdf" className="rounded-lg bg-slate-900 px-4 py-2 text-white">Compress PDF</Link>
            <Link href="/pdf-to-word" className="rounded-lg bg-slate-900 px-4 py-2 text-white">PDF to Word</Link>
            <Link href="/best-free-pdf-tools-in-2026" className="rounded-lg bg-white px-4 py-2 text-slate-900 border border-slate-300">Best Free PDF Tools in 2026</Link>
          </div>
        </section>
      </article>
    </main>
  );
}
