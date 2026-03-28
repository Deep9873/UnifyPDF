import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAdminAuth } from "@/lib/admin/api";
import { ADMIN_PERMISSIONS } from "@/lib/admin/permissions";
import { createAuditLog } from "@/lib/admin/audit";
import { revalidatePath } from "next/cache";

export async function GET(req: NextRequest) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.contentRead, async () => {
    const [siteContent, posts, faqs, testimonials, announcements] = await Promise.all([
      prisma.siteContent.findMany({ orderBy: { key: "asc" } }),
      prisma.blogPost.findMany({ orderBy: { updatedAt: "desc" }, take: 100 }),
      prisma.faqItem.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.testimonial.findMany({ orderBy: { name: "asc" } }),
      prisma.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    ]);
    const pageSeo = siteContent
      .filter((item: { key: string }) => item.key.startsWith("seo:/"))
      .map((item: { key: string; value: unknown; updatedAt: Date }) => {
        const value = item.value as Record<string, unknown>;
        const keywordsRaw = value?.keywords;
        const keywords = Array.isArray(keywordsRaw)
          ? keywordsRaw.map((k: unknown) => String(k || "").trim()).filter(Boolean)
          : typeof keywordsRaw === "string"
          ? keywordsRaw.split(",").map((k: string) => k.trim()).filter(Boolean)
          : [];

        return {
          key: item.key,
          path: item.key.replace(/^seo:/, ""),
          title: typeof value?.title === "string" ? value.title : "",
          description: typeof value?.description === "string" ? value.description : "",
          keywords,
          noindex: Boolean(value?.noindex),
          nofollow: Boolean(value?.nofollow),
          canonicalPath: typeof value?.canonicalPath === "string" ? value.canonicalPath : "",
          updatedAt: item.updatedAt,
        };
      });

    return NextResponse.json({ siteContent, pageSeo, posts, faqs, testimonials, announcements });
  });
}

export async function PUT(req: NextRequest) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.contentWrite, async (actor) => {
    const body = await req.json().catch(() => null);
    const entity = String(body?.entity || "");
    if (!entity) {
      return NextResponse.json({ error: "entity is required." }, { status: 400 });
    }

    let data: unknown;
    if (entity === "siteContent") {
      data = await prisma.siteContent.upsert({
        where: { key: body.key },
        create: { key: body.key, value: body.value ?? {} },
        update: { value: body.value ?? {} },
      });
    } else if (entity === "pageSeo") {
      const path = String(body.path || "").trim();
      if (!path.startsWith("/")) {
        return NextResponse.json(
          { error: "path must start with / (example: /pricing)." },
          { status: 400 }
        );
      }

      const key = `seo:${path.replace(/\/+$/, "") || "/"}`;
      const rawKeywords = body.keywords;
      const keywords = Array.isArray(rawKeywords)
        ? rawKeywords.map((k: unknown) => String(k || "").trim()).filter(Boolean)
        : String(rawKeywords || "")
            .split(",")
            .map((k) => k.trim())
            .filter(Boolean);

      data = await prisma.siteContent.upsert({
        where: { key },
        create: {
          key,
          value: {
            title: String(body.title || "").trim(),
            description: String(body.description || "").trim(),
            keywords,
            noindex: Boolean(body.noindex),
            nofollow: Boolean(body.nofollow),
            canonicalPath: String(body.canonicalPath || "").trim() || null,
          },
        },
        update: {
          value: {
            title: String(body.title || "").trim(),
            description: String(body.description || "").trim(),
            keywords,
            noindex: Boolean(body.noindex),
            nofollow: Boolean(body.nofollow),
            canonicalPath: String(body.canonicalPath || "").trim() || null,
          },
        },
      });
      revalidatePath(path);
      if (path === "/") {
        revalidatePath("/", "layout");
      }
    } else if (entity === "blogPost") {
      const slug = String(body.slug || "").trim();
      const title = String(body.title || "").trim();
      const excerpt = String(body.excerpt || "").trim();
      const content = String(body.content || "");
      if (!slug) {
        return NextResponse.json({ error: "blog slug is required." }, { status: 400 });
      }
      if (!title) {
        return NextResponse.json({ error: "blog title is required." }, { status: 400 });
      }
      if (content.trim().length < 50) {
        return NextResponse.json(
          { error: "Blog content must be at least 50 characters." },
          { status: 400 }
        );
      }
      data = await prisma.blogPost.upsert({
        where: { slug },
        create: {
          slug,
          title,
          excerpt: excerpt || null,
          content,
          published: Boolean(body.published),
          publishedAt: body.published ? new Date() : null,
        },
        update: {
          title,
          excerpt: excerpt || null,
          content,
          published: Boolean(body.published),
          publishedAt: body.published ? new Date() : null,
        },
      });
      revalidatePath("/blog");
      revalidatePath(`/blog/${slug}`);
    } else if (entity === "faq") {
      if (body.id) {
        data = await prisma.faqItem.update({
          where: { id: body.id },
          data: {
            question: body.question,
            answer: body.answer,
            sortOrder: Number(body.sortOrder || 0),
            active: body.active ?? true,
          },
        });
      } else {
        data = await prisma.faqItem.create({
          data: {
            question: body.question,
            answer: body.answer,
            sortOrder: Number(body.sortOrder || 0),
            active: body.active ?? true,
          },
        });
      }
    } else if (entity === "announcement") {
      data = await prisma.announcement.create({
        data: {
          title: body.title,
          body: body.body,
          type: body.type || "INFO",
          active: body.active ?? true,
          startsAt: body.startsAt ? new Date(body.startsAt) : null,
          endsAt: body.endsAt ? new Date(body.endsAt) : null,
        },
      });
    } else {
      return NextResponse.json({ error: "Unsupported entity." }, { status: 400 });
    }

    await createAuditLog({
      actorId: actor.id,
      action: `admin.content.${entity}.upsert`,
      entity,
      metadata: { key: body.key, slug: body.slug, id: body.id },
      req,
    });

    return NextResponse.json({ data });
  });
}
