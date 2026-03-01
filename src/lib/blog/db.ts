import { prisma } from "@/lib/prisma";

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

export function keywordsFromBlogText(title: string, excerpt: string): string[] {
  const text = `${title} ${excerpt}`.toLowerCase();
  const words = text
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4);

  const unique = Array.from(new Set(words)).slice(0, 20);
  return Array.from(new Set(["unifypdf blog", "pdf guide", ...unique]));
}
