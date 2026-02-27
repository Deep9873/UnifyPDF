import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BLOG_ENTRIES, BLOG_MAP } from "@/lib/seo/blog";
import { buildMetadataWithOverrides } from "@/lib/seo/metadata";
import { BlogTemplate } from "@/components/seo/blog-template";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return BLOG_ENTRIES.map((x) => ({ slug: x.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = BLOG_MAP.get(slug);
  if (!post) return { title: "Blog - UnifyPDF", robots: { index: false, follow: false } };
  const meta = await buildMetadataWithOverrides({
    title: post.title,
    description: post.description,
    path: `/blog/${post.slug}`,
  });
  return {
    ...meta,
    keywords: post.keywords,
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = BLOG_MAP.get(slug);
  if (!post) notFound();
  return <BlogTemplate post={post} />;
}
