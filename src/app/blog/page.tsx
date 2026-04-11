import type { Metadata } from "next";
import Link from "next/link";
import { BLOG_ENTRIES } from "@/lib/seo/blog";
import { buildMetadataWithOverrides } from "@/lib/seo/metadata";
import { excerptFromContent, getPublishedDbBlogPosts, isDbBlogRichEnough, keywordsFromBlogText } from "@/lib/blog/db";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

export async function generateMetadata(): Promise<Metadata> {
  const meta = await buildMetadataWithOverrides({
    title: "UnifyPDF Blog - PDF Guides, Tutorials, and Comparisons",
    description:
      "Read practical guides on merge, split, compress, convert, secure, and sign PDF workflows. SEO-friendly tutorials for teams, students, legal, and HR users.",
    path: "/blog",
  });
  return {
    ...meta,
    keywords: [
      "pdf blog",
      "pdf tutorials",
      "merge pdf guide",
      "compress pdf guide",
      "pdf workflow tips",
      "unifypdf blog",
      "ilovepdf alternative guide",
      "smallpdf alternative guide",
      "adobe acrobat online comparison",
    ],
  };
}

export default async function BlogIndexPage() {
  const dbPosts = await getPublishedDbBlogPosts();
  const staticSlugs = new Set(BLOG_ENTRIES.map((post) => post.slug));
  const mergedPosts = [
    ...BLOG_ENTRIES.map((post) => ({
      slug: post.slug,
      title: post.title,
      description: post.description,
      keywords: post.keywords,
    })),
    ...dbPosts
      .filter((post) => !staticSlugs.has(post.slug))
      .filter((post) => isDbBlogRichEnough(post.content, post.excerpt))
      .map((post) => {
        const description = post.excerpt?.trim() || excerptFromContent(post.content);
        return {
          slug: post.slug,
          title: post.title,
          description,
          keywords: keywordsFromBlogText(post.title, description),
        };
      }),
  ];

  return (
    <main className="min-h-screen bg-white">
      <Navbar />
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-28 sm:px-6 lg:px-8">
        <p className="text-xs font-black uppercase tracking-[0.24em] text-slate-400">AI Summary</p>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">UnifyPDF Blog</h1>
        <p className="mt-4 max-w-3xl rounded-3xl border border-slate-200 bg-slate-50 p-6 text-base leading-7 text-slate-700">
          Clear guides for PDF workflows, tool comparisons, privacy questions, and document tasks that show up in real work. These articles are written to help you finish the job, not just browse another thin content hub.
        </p>
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          {mergedPosts.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="rounded-2xl border border-slate-200 p-5 transition hover:border-slate-400"
            >
              <h2 className="text-lg font-bold text-slate-900">{post.title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">{post.description}</p>
              <p className="mt-3 text-xs font-semibold text-slate-500">
                {post.keywords.slice(0, 4).join(" / ")}
              </p>
            </Link>
          ))}
        </div>
      </section>
      <Footer />
    </main>
  );
}
