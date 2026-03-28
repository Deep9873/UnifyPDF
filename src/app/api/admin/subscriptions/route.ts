import { NextRequest, NextResponse } from "next/server";
import { Plan, SubscriptionStatus } from "@/lib/db/enums";
import { prisma } from "@/lib/prisma";
import { withAdminAuth } from "@/lib/admin/api";
import { ADMIN_PERMISSIONS } from "@/lib/admin/permissions";
import { createAuditLog } from "@/lib/admin/audit";
import { computeDaysLeft } from "@/lib/subscription/pro-expiry";

type ProUserRow = {
  id: string;
  email: string;
  name: string | null;
  proExpiresAt: Date | null;
  updatedAt: Date;
  subscriptions: Array<{
    endsAt: Date | null;
    createdAt: Date;
  }>;
};

type SubscriptionListItem = {
  endsAt: Date | null;
  user: {
    proExpiresAt: Date | null;
  };
};

function parseDateValue(value: string, asEndOfDay: boolean): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T${asEndOfDay ? "23:59:59.999" : "00:00:00.000"}Z`);
  }
  return new Date(value);
}

export async function GET(req: NextRequest) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.subscriptionsRead, async () => {
    const status = req.nextUrl.searchParams.get("status") as SubscriptionStatus | null;
    const expiryFilter = String(req.nextUrl.searchParams.get("expiryFilter") || "all").toLowerCase();
    const sortByRaw = String(req.nextUrl.searchParams.get("sortBy") || "createdAt");
    const sortOrderRaw = String(req.nextUrl.searchParams.get("sortOrder") || "desc").toLowerCase();
    const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") || 1));
    const pageSize = Math.max(10, Math.min(100, Number(req.nextUrl.searchParams.get("pageSize") || 20)));
    const sortOrder = sortOrderRaw === "asc" ? "asc" : "desc";
    const sortByMap: Record<string, "createdAt" | "startsAt" | "endsAt" | "amountCents" | "status"> = {
      createdAt: "createdAt",
      startsAt: "startsAt",
      endsAt: "endsAt",
      amountCents: "amountCents",
      status: "status",
      daysLeft: "endsAt",
    };
    const sortBy = sortByMap[sortByRaw] || "createdAt";

    const now = new Date();
    const next7 = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const andFilters: Array<Record<string, unknown>> = [];
    if (status) andFilters.push({ status });
    if (expiryFilter === "expired") {
      andFilters.push({ endsAt: { lt: now } });
    } else if (expiryFilter === "expiring") {
      andFilters.push({ endsAt: { gte: now, lte: next7 } });
    } else if (expiryFilter === "active") {
      andFilters.push({ OR: [{ endsAt: null }, { endsAt: { gte: now } }] });
    }

    const where = andFilters.length > 0 ? { AND: andFilters } : {};
    let pricingPlans = await prisma.pricingPlan.findMany({ orderBy: { plan: "asc" } });
    if (pricingPlans.length === 0) {
      await prisma.pricingPlan.createMany({
        data: [
          { plan: Plan.FREE, amountCents: 0, currency: "usd", interval: "month", active: true },
          { plan: Plan.PRO, amountCents: 999, currency: "usd", interval: "month", active: true },
        ],
      });
      pricingPlans = await prisma.pricingPlan.findMany({ orderBy: { plan: "asc" } });
    }

    const pricingContent = await prisma.siteContent.findUnique({
      where: { key: "pricing_plan_content" },
    });

    const [total, items, payments, webhooks, proUsersRaw] = await Promise.all([
      prisma.subscription.count({ where }),
      prisma.subscription.findMany({
        where,
        include: { user: { select: { id: true, email: true, name: true, plan: true, proExpiresAt: true } } },
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.payment.findMany({
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
      prisma.stripeWebhookLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
      prisma.user.findMany({
        where: { plan: Plan.PRO },
        select: {
          id: true,
          email: true,
          name: true,
          proExpiresAt: true,
          updatedAt: true,
          subscriptions: {
            where: { status: SubscriptionStatus.ACTIVE },
            select: { endsAt: true, createdAt: true },
            orderBy: [{ endsAt: "desc" }, { createdAt: "desc" }],
            take: 10,
          },
        },
        orderBy: { updatedAt: "desc" },
        take: 100,
      }),
    ]);

    const nowMs = Date.now();
    const proUsers = (proUsersRaw as ProUserRow[]).map((user: ProUserRow) => {
      const hasIndefinite = user.subscriptions.some(
        (sub: ProUserRow["subscriptions"][number]) => !sub.endsAt
      );
      const latestActiveExpiry = user.subscriptions.find(
        (sub: ProUserRow["subscriptions"][number]) =>
          Boolean(sub.endsAt && sub.endsAt.getTime() > nowMs)
      )?.endsAt || null;
      const effectiveExpiry = hasIndefinite
        ? null
        : latestActiveExpiry
        ? !user.proExpiresAt || user.proExpiresAt.getTime() <= latestActiveExpiry.getTime()
          ? latestActiveExpiry
          : user.proExpiresAt
        : user.proExpiresAt;

      return {
        id: user.id,
        email: user.email,
        name: user.name,
        proExpiresAt: effectiveExpiry,
        daysLeft: computeDaysLeft(effectiveExpiry),
        updatedAt: user.updatedAt,
      };
    });

    return NextResponse.json({
      items: items.map((sub: SubscriptionListItem) => ({
        ...sub,
        daysLeft: computeDaysLeft(sub.endsAt || sub.user.proExpiresAt || null),
      })),
      proUsers,
      payments,
      webhooks,
      pricingPlans,
      pricingContent: pricingContent?.value || {
        FREE: { description: "Free plan", features: ["10 daily operations", "Max 50MB file size"] },
        PRO: { description: "Pro plan", features: ["Unlimited operations", "Max 500MB file size", "Priority processing"] },
        customPlans: [],
      },
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
      filters: {
        status,
        expiryFilter,
        sortBy,
        sortOrder,
      },
    });
  });
}

export async function PUT(req: NextRequest) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.subscriptionsWrite, async (actor) => {
    const body = await req.json().catch(() => null);
    const action = String(body?.action || "");
    const subscriptionId = String(body?.subscriptionId || "");
    const status = body?.status as SubscriptionStatus | undefined;
    const refundPaymentId = String(body?.refundPaymentId || "");

    if (action === "manual_activate") {
      const email = String(body?.email || "").toLowerCase().trim();
      if (!email) {
        return NextResponse.json({ error: "email is required." }, { status: 400 });
      }
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        return NextResponse.json({ error: "User not found." }, { status: 404 });
      }

      const amountCents = Number(body?.amountCents ?? 999);
      const currency = String(body?.currency || "usd").toLowerCase().trim() || "usd";
      const durationDaysRaw = Number(body?.durationDays ?? 30);
      const durationDays = Number.isFinite(durationDaysRaw)
        ? Math.max(1, Math.min(3650, Math.floor(durationDaysRaw)))
        : 30;
      const now = new Date();
      const end = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);

      const [subscription] = await prisma.$transaction([
        prisma.subscription.create({
          data: {
            userId: user.id,
            status: "ACTIVE",
            plan: "PRO",
            amountCents,
            currency,
            startsAt: now,
            endsAt: end,
          },
        }),
        prisma.user.update({
          where: { id: user.id },
          data: {
            plan: "PRO",
            proExpiresAt: end,
          },
        }),
      ]);

      await createAuditLog({
        actorId: actor.id,
        targetUserId: user.id,
        action: "admin.subscription.manual_activate",
        entity: "Subscription",
        entityId: subscription.id,
        metadata: { amountCents, currency, durationDays, endsAt: end.toISOString() },
        req,
      });

      return NextResponse.json({ subscription });
    }

    if (action === "update_timeline") {
      const id = String(body?.subscriptionId || "");
      if (!id) {
        return NextResponse.json({ error: "subscriptionId is required." }, { status: 400 });
      }

      const startsAtRaw = body?.startsAt ? String(body.startsAt) : "";
      const endsAtRaw = body?.endsAt ? String(body.endsAt) : "";
      const startsAt = startsAtRaw ? parseDateValue(startsAtRaw, false) : null;
      const endsAt = endsAtRaw ? parseDateValue(endsAtRaw, true) : null;

      if ((startsAt && Number.isNaN(startsAt.getTime())) || (endsAt && Number.isNaN(endsAt.getTime()))) {
        return NextResponse.json({ error: "Invalid startsAt or endsAt date." }, { status: 400 });
      }

      if (startsAt && endsAt && startsAt.getTime() > endsAt.getTime()) {
        return NextResponse.json({ error: "startsAt cannot be later than endsAt." }, { status: 400 });
      }

      const current = await prisma.subscription.findUnique({
        where: { id },
        select: { id: true, userId: true, startsAt: true, endsAt: true, status: true },
      });
      if (!current) {
        return NextResponse.json({ error: "Subscription not found." }, { status: 404 });
      }

      const nextStartsAt = startsAt || current.startsAt;
      const nextEndsAt = endsAtRaw ? endsAt : current.endsAt;
      const now = new Date();
      const shouldBePro = Boolean(nextEndsAt && nextEndsAt.getTime() > now.getTime());

      const [updated] = await prisma.$transaction([
        prisma.subscription.update({
          where: { id },
          data: {
            startsAt: nextStartsAt,
            endsAt: nextEndsAt,
            status: shouldBePro ? SubscriptionStatus.ACTIVE : SubscriptionStatus.CANCELED,
          },
        }),
        prisma.user.update({
          where: { id: current.userId },
          data: {
            proExpiresAt: nextEndsAt,
            plan: shouldBePro ? Plan.PRO : Plan.FREE,
          },
        }),
      ]);

      await createAuditLog({
        actorId: actor.id,
        targetUserId: current.userId,
        action: "admin.subscription.update_timeline",
        entity: "Subscription",
        entityId: updated.id,
        metadata: {
          startsAt: updated.startsAt.toISOString(),
          endsAt: updated.endsAt?.toISOString() || null,
          status: updated.status,
        },
        req,
      });

      return NextResponse.json({ subscription: updated, daysLeft: computeDaysLeft(updated.endsAt) });
    }

    if (action === "upsert_pricing_plan") {
      const plan = String(body?.plan || "").toUpperCase();
      if (plan !== "FREE" && plan !== "PRO") {
        return NextResponse.json({ error: "plan must be FREE or PRO." }, { status: 400 });
      }
      const amountCents = Number(body?.amountCents);
      if (!Number.isFinite(amountCents) || amountCents < 0) {
        return NextResponse.json({ error: "amountCents must be a non-negative number." }, { status: 400 });
      }
      const updated = await prisma.pricingPlan.upsert({
        where: { plan: plan as Plan },
        create: {
          plan: plan as Plan,
          amountCents,
          currency: String(body?.currency || "usd").toLowerCase(),
          interval: String(body?.interval || "month").toLowerCase(),
          active: body?.active !== false,
        },
        update: {
          amountCents,
          currency: String(body?.currency || "usd").toLowerCase(),
          interval: String(body?.interval || "month").toLowerCase(),
          active: body?.active !== false,
        },
      });
      await createAuditLog({
        actorId: actor.id,
        action: "admin.subscription.upsert_pricing_plan",
        entity: "PricingPlan",
        entityId: updated.id,
        metadata: {
          plan: updated.plan,
          amountCents: updated.amountCents,
          currency: updated.currency,
          interval: updated.interval,
          active: updated.active,
        },
        req,
      });
      return NextResponse.json({ pricingPlan: updated });
    }

    if (action === "save_pricing_content") {
      const content = body?.content;
      if (!content || typeof content !== "object") {
        return NextResponse.json({ error: "content object is required." }, { status: 400 });
      }
      const row = await prisma.siteContent.upsert({
        where: { key: "pricing_plan_content" },
        create: { key: "pricing_plan_content", value: content },
        update: { value: content },
      });
      await createAuditLog({
        actorId: actor.id,
        action: "admin.subscription.save_pricing_content",
        entity: "SiteContent",
        entityId: row.id,
        req,
      });
      return NextResponse.json({ pricingContent: row.value });
    }

    if (refundPaymentId) {
      const payment = await prisma.payment.update({
        where: { id: refundPaymentId },
        data: { status: "REFUNDED", refundedAmountCents: body?.refundedAmountCents || 0 },
      });
      await createAuditLog({
        actorId: actor.id,
        action: "admin.payment.refund",
        entity: "Payment",
        entityId: payment.id,
        metadata: { refundedAmountCents: payment.refundedAmountCents },
        req,
      });
      return NextResponse.json({ payment });
    }

    if (!subscriptionId || !status) {
      return NextResponse.json(
        { error: "subscriptionId and status are required." },
        { status: 400 }
      );
    }

    const now = new Date();
    const current = await prisma.subscription.findUnique({
      where: { id: subscriptionId },
      select: { id: true, userId: true, endsAt: true },
    });
    if (!current) {
      return NextResponse.json({ error: "Subscription not found." }, { status: 404 });
    }

    const [updated] = await prisma.$transaction([
      prisma.subscription.update({
        where: { id: subscriptionId },
        data: {
          status,
          canceledAt: status === SubscriptionStatus.CANCELED ? new Date() : null,
        },
      }),
      prisma.user.update({
        where: { id: current.userId },
        data:
          status === SubscriptionStatus.ACTIVE
            ? {
                plan: Plan.PRO,
                proExpiresAt:
                  current.endsAt && current.endsAt.getTime() > now.getTime()
                    ? current.endsAt
                    : new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
              }
            : { plan: Plan.FREE, proExpiresAt: null },
      }),
    ]);

    await createAuditLog({
      actorId: actor.id,
      targetUserId: current.userId,
      action: "admin.subscription.update",
      entity: "Subscription",
      entityId: updated.id,
      metadata: { status: updated.status },
      req,
    });

    return NextResponse.json({ subscription: updated });
  });
}
