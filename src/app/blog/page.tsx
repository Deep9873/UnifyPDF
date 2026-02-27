import type { Metadata } from "next";
import Link from "next/link";
import { BLOG_ENTRIES } from "@/lib/seo/blog";
import { buildMetadataWithOverrides } from "@/lib/seo/metadata";
import { excerptFromContent, getPublishedDbBlogPosts, keywordsFromBlogText } from "@/lib/blog/db";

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
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold sm:text-4xl">UnifyPDF Blog</h1>
      <p className="mt-3 max-w-3xl text-slate-600">
        Human-friendly guides to help you run fast, secure, and reliable PDF workflows.
      </p>
      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
        {mergedPosts.map((post) => (
          <Link
            key={post.slug}
            href={`/blog/${post.slug}`}
            className="rounded-2xl border border-slate-200 p-5 transition hover:border-slate-400"
          >
            <h2 className="text-lg font-bold text-slate-900">{post.title}</h2>
            <p className="mt-2 text-sm text-slate-600">{post.description}</p>
            <p className="mt-3 text-xs font-semibold text-slate-500">
              {post.keywords.slice(0, 5).join(" - ")}
            </p>
          </Link>
        ))}
      </div>
    </main>
  );
}
