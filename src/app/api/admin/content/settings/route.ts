import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAdminAuth } from "@/lib/admin/api";
import { ADMIN_PERMISSIONS } from "@/lib/admin/permissions";
import { createAuditLog } from "@/lib/admin/audit";

export async function GET(req: NextRequest) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.contentRead, async () => {
    const [siteContent, posts, faqs, testimonials, announcements] = await Promise.all([
      prisma.siteContent.findMany({ orderBy: { key: "asc" } }),
      prisma.blogPost.findMany({ orderBy: { updatedAt: "desc" }, take: 100 }),
      prisma.faqItem.findMany({ orderBy: { sortOrder: "asc" } }),
      prisma.testimonial.findMany({ orderBy: { name: "asc" } }),
      prisma.announcement.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    ]);
    return NextResponse.json({ siteContent, posts, faqs, testimonials, announcements });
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
    } else if (entity === "blogPost") {
      data = await prisma.blogPost.upsert({
        where: { slug: body.slug },
        create: {
          slug: body.slug,
          title: body.title,
          excerpt: body.excerpt ?? null,
          content: body.content ?? "",
          published: Boolean(body.published),
          publishedAt: body.published ? new Date() : null,
        },
        update: {
          title: body.title,
          excerpt: body.excerpt ?? null,
          content: body.content ?? "",
          published: Boolean(body.published),
          publishedAt: body.published ? new Date() : null,
        },
      });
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
