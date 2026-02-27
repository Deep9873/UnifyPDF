import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BLOG_ENTRIES, BLOG_MAP } from "@/lib/seo/blog";
import { buildMetadataWithOverrides } from "@/lib/seo/metadata";
import { BlogTemplate } from "@/components/seo/blog-template";
import {
  excerptFromContent,
  getPublishedDbBlogPostBySlug,
  getPublishedDbBlogPosts,
  keywordsFromBlogText,
} from "@/lib/blog/db";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const dbPosts = await getPublishedDbBlogPosts();
  return [
    ...BLOG_ENTRIES.map((x) => ({ slug: x.slug })),
    ...dbPosts.map((post) => ({ slug: post.slug })),
  ];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const staticPost = BLOG_MAP.get(slug);
  if (staticPost) {
    const meta = await buildMetadataWithOverrides({
      title: staticPost.title,
      description: staticPost.description,
      path: `/blog/${staticPost.slug}`,
    });
    return {
      ...meta,
      keywords: staticPost.keywords,
    };
  }

  const dbPost = await getPublishedDbBlogPostBySlug(slug);
  if (!dbPost) return { title: "Blog - UnifyPDF", robots: { index: false, follow: false } };

  const description = dbPost.excerpt?.trim() || excerptFromContent(dbPost.content);
  const meta = await buildMetadataWithOverrides({
    title: `${dbPost.title} | UnifyPDF`,
    description,
    path: `/blog/${dbPost.slug}`,
  });

  return {
    ...meta,
    keywords: keywordsFromBlogText(dbPost.title, description),
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const staticPost = BLOG_MAP.get(slug);
  if (staticPost) return <BlogTemplate post={staticPost} />;

  const dbPost = await getPublishedDbBlogPostBySlug(slug);
  if (!dbPost) notFound();
  const description = dbPost.excerpt?.trim() || excerptFromContent(dbPost.content);
  const paragraphs = dbPost.content
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <BlogTemplate
      post={{
        slug: dbPost.slug,
        title: dbPost.title,
        description,
        keywords: keywordsFromBlogText(dbPost.title, description),
        toc: ["Overview", "Key Takeaways"],
        sections: [
          {
            heading: "Overview",
            paragraphs: paragraphs.length ? paragraphs : [description],
          },
          {
            heading: "Key Takeaways",
            paragraphs: [
              "Use this workflow with UnifyPDF tools for faster, cleaner output.",
              "For best results, review quality and structure before sharing.",
            ],
          },
        ],
      }}
    />
  );
}
