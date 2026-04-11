import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BLOG_ENTRIES, BLOG_MAP } from "@/lib/seo/blog";
import { buildMetadataWithOverrides } from "@/lib/seo/metadata";
import { BlogTemplate } from "@/components/seo/blog-template";
import {
  buildDbBlogSections,
  excerptFromContent,
  getPublishedDbBlogPostBySlug,
  getPublishedDbBlogPosts,
  getBlogParagraphs,
  isDbBlogRichEnough,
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
  const richEnough = isDbBlogRichEnough(dbPost.content, dbPost.excerpt);
  const meta = await buildMetadataWithOverrides({
    title: `${dbPost.title} | UnifyPDF`,
    description,
    path: `/blog/${dbPost.slug}`,
  });

  return {
    ...meta,
    keywords: keywordsFromBlogText(dbPost.title, description),
    robots: richEnough ? meta.robots : { index: false, follow: true },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const staticPost = BLOG_MAP.get(slug);
  if (staticPost) return <BlogTemplate post={staticPost} />;

  const dbPost = await getPublishedDbBlogPostBySlug(slug);
  if (!dbPost) notFound();
  const description = dbPost.excerpt?.trim() || excerptFromContent(dbPost.content);
  const paragraphs = getBlogParagraphs(dbPost.content);

  return (
    <BlogTemplate
      post={{
        slug: dbPost.slug,
        title: dbPost.title,
        description,
        keywords: keywordsFromBlogText(dbPost.title, description),
        summary: description,
        intro: paragraphs[0] || description,
        sections: buildDbBlogSections(dbPost.content),
        faqs: [],
        internalLinks: [
          { href: "/tools", label: "All PDF tools", description: "Browse the full tool library." },
          { href: "/best-free-pdf-tools-in-2026", label: "Best free PDF tools in 2026", description: "Compare common PDF workflows and platforms." },
          { href: "/contact", label: "Contact support", description: "Ask for help if a tool workflow is blocked." },
        ],
        conclusion:
          "Use the related guides and tool pages to move from article reading into the actual workflow you need.",
      }}
    />
  );
}
