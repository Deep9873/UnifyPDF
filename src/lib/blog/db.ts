import { prisma } from "@/lib/prisma";
import type { ContentSection } from "@/lib/content/types";

export type DbBlogPost = {
  slug: string;
  title: string;
  excerpt: string | null;
  content: string;
  publishedAt: Date | null;
  updatedAt: Date;
};

export async function getPublishedDbBlogPosts(): Promise<DbBlogPost[]> {
  try {
    return await prisma.blogPost.findMany({
      where: { published: true },
      orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
      select: {
        slug: true,
        title: true,
        excerpt: true,
        content: true,
        publishedAt: true,
        updatedAt: true,
      },
    });
  } catch {
    return [];
  }
}

export async function getPublishedDbBlogPostBySlug(slug: string): Promise<DbBlogPost | null> {
  try {
    return await prisma.blogPost.findFirst({
      where: { slug, published: true },
      select: {
        slug: true,
        title: true,
        excerpt: true,
        content: true,
        publishedAt: true,
        updatedAt: true,
      },
    });
  } catch {
    return null;
  }
}

export function excerptFromContent(content: string): string {
  return content
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
}

export function getBlogParagraphs(content: string): string[] {
  return content
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function isDbBlogRichEnough(content: string, excerpt?: string | null): boolean {
  const paragraphs = getBlogParagraphs(content);
  const wordCount = content.trim().split(/\s+/).filter(Boolean).length;
  const summaryLength = (excerpt || "").trim().length;
  return paragraphs.length >= 5 && wordCount >= 350 && summaryLength >= 80;
}

export function buildDbBlogSections(content: string): ContentSection[] {
  const paragraphs = getBlogParagraphs(content);
  if (paragraphs.length === 0) {
    return [
      {
        heading: "Overview",
        paragraphs: ["This article does not have enough published detail yet."],
      },
    ];
  }

  const chunkSize = Math.max(2, Math.ceil(paragraphs.length / 3));
  const chunks = [];
  for (let index = 0; index < paragraphs.length; index += chunkSize) {
    chunks.push(paragraphs.slice(index, index + chunkSize));
  }

  const headings = ["Overview", "Key details", "Practical takeaways"];
  return chunks.map((chunk, index) => ({
    heading: headings[index] || `Section ${index + 1}`,
    paragraphs: chunk,
  }));
}

export function keywordsFromBlogText(title: string, excerpt: string): string[] {
  const text = `${title} ${excerpt}`.toLowerCase();
  const words = text
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4);

  const unique = Array.from(new Set(words)).slice(0, 20);
  return Array.from(new Set(["unifypdf blog", "pdf guide", ...unique]));
}
