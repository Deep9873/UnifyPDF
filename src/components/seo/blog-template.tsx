import Link from "next/link";
import type { BlogEntry } from "@/lib/seo/blog";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { JsonLd } from "@/components/seo/json-ld";
import { buildBreadcrumbJsonLd, buildFaqJsonLd } from "@/lib/seo/jsonld";
import { absoluteUrl } from "@/lib/seo/metadata";

export function BlogTemplate({ post }: { post: BlogEntry }) {
  const toc = [...post.sections.map((section) => section.heading), ...(post.faqs.length ? ["Frequently asked questions"] : [])];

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
        }}
      />
      {post.faqs.length ? <JsonLd data={buildFaqJsonLd(post.faqs)} /> : null}
      <Navbar />

      <article className="mx-auto max-w-4xl px-4 pb-16 pt-28 sm:px-6 lg:px-8">
        <nav className="mb-6 text-sm text-slate-500">
          <Link href="/">Home</Link> / <Link href="/blog">Blog</Link> / {post.title}
        </nav>

        <p className="text-xs font-black uppercase tracking-[0.24em] text-slate-400">AI Summary</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">{post.title}</h1>
        <p className="mt-4 rounded-3xl border border-slate-200 bg-slate-50 p-6 text-base leading-7 text-slate-700">
          {post.summary}
        </p>

        <section className="mt-8 space-y-4 text-slate-700">
          <h2 className="text-2xl font-bold text-slate-900">Why this guide matters</h2>
          <p>{post.intro}</p>
          <p>{post.description}</p>
        </section>

        <section className="mt-8 rounded-3xl border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-900">Table of contents</h2>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-slate-700">
            {toc.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
        </section>

        <div className="mt-10 space-y-10">
          {post.sections.map((section) => (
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

        {post.faqs.length ? (
          <section className="mt-10">
            <h2 className="text-2xl font-bold text-slate-900">Frequently asked questions</h2>
            <div className="mt-4 space-y-3">
              {post.faqs.map((faq) => (
                <details key={faq.question} className="rounded-2xl border border-slate-200 p-4">
                  <summary className="cursor-pointer font-semibold text-slate-900">{faq.question}</summary>
                  <p className="mt-2 text-slate-700">{faq.answer}</p>
                </details>
              ))}
            </div>
          </section>
        ) : null}

        <section className="mt-10">
          <h2 className="text-2xl font-bold text-slate-900">Related pages</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {post.internalLinks.map((link) => (
              <Link key={link.href} href={link.href} className="rounded-2xl border border-slate-200 p-4 transition hover:border-slate-400">
                <p className="font-semibold text-slate-900">{link.label}</p>
                {link.description ? <p className="mt-1 text-sm text-slate-600">{link.description}</p> : null}
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-10 rounded-3xl border border-slate-200 bg-slate-50 p-6">
          <h2 className="text-2xl font-bold text-slate-900">Conclusion</h2>
          <p className="mt-3 text-slate-700">{post.conclusion}</p>
        </section>
      </article>

      <Footer />
    </main>
  );
}
