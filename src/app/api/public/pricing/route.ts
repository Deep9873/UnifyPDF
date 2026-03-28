import { NextResponse } from "next/server";
import { Plan } from "@/lib/db/enums";
import { prisma } from "@/lib/prisma";

type PricingPlanRow = {
  plan: string;
  amountCents: number;
  currency: string;
  interval: string | null;
};

type CustomPlanContent = {
  id: string;
  name: string;
  priceLabel: string;
  description: string;
  features: string[];
  active: boolean;
};

const fallback = {
  FREE: {
    description: "Perfect for occasional use",
    features: [
      "10 operations per day",
      "50MB max file size",
      "All basic tools",
      "Standard processing speed",
      "Community support",
    ],
  },
  PRO: {
    description: "For professionals and teams",
    features: [
      "Unlimited operations",
      "500MB max file size",
      "All tools including premium",
      "Priority processing",
      "No advertisements",
    ],
  },
  customPlans: [] as CustomPlanContent[],
};

export async function GET() {
  try {
    const [plans, content] = await Promise.all([
      prisma.pricingPlan.findMany({
        where: { active: true },
        orderBy: { plan: "asc" },
      }),
      prisma.siteContent.findUnique({
        where: { key: "pricing_plan_content" },
      }),
    ]);

    const value = (content?.value || fallback) as {
      FREE?: { description?: string; features?: string[] };
      PRO?: { description?: string; features?: string[] };
      customPlans?: CustomPlanContent[];
    };

    const mapped = plans.map((plan: PricingPlanRow) => {
      const contentBlock =
        plan.plan === Plan.PRO ? value.PRO || fallback.PRO : value.FREE || fallback.FREE;

      return {
        name: plan.plan === Plan.PRO ? "Pro" : "Free",
        key: plan.plan,
        price:
          plan.amountCents === 0
            ? "$0"
            : new Intl.NumberFormat("en-US", {
                style: "currency",
                currency: (plan.currency || "usd").toUpperCase(),
                minimumFractionDigits: 0,
                maximumFractionDigits: 2,
              }).format(plan.amountCents / 100),
        period: plan.plan === Plan.PRO ? `/${plan.interval || "month"}` : "forever",
        description:
          contentBlock.description ||
          (plan.plan === Plan.PRO ? fallback.PRO.description : fallback.FREE.description),
        features:
          contentBlock.features?.length
            ? contentBlock.features
            : plan.plan === Plan.PRO
            ? fallback.PRO.features
            : fallback.FREE.features,
        popular: plan.plan === Plan.PRO,
        cta: plan.plan === Plan.PRO ? "Buy Now" : "Get Started",
      };
    });

    const customPlans = (value.customPlans || []).filter(
      (p: CustomPlanContent) => p.active !== false
    );

    return NextResponse.json({
      plans: mapped,
      customPlans,
    });
  } catch (error) {
    console.error("Pricing fallback (DB unavailable):", error);
    return NextResponse.json({
      plans: [
        {
          name: "Free",
          key: "FREE",
          price: "$0",
          period: "forever",
          description: fallback.FREE.description,
          features: fallback.FREE.features,
          popular: false,
          cta: "Get Started",
        },
        {
          name: "Pro",
          key: "PRO",
          price: "$9",
          period: "/month",
          description: fallback.PRO.description,
          features: fallback.PRO.features,
          popular: true,
          cta: "Buy Now",
        },
      ],
      customPlans: [],
    });
  }
}
