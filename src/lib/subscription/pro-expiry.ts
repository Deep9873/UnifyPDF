import { SubscriptionStatus } from "@/lib/db/enums";
import { prisma } from "@/lib/prisma";

const DAY_MS = 24 * 60 * 60 * 1000;

export function computeDaysLeft(expiresAt: Date | null): number | null {
  if (!expiresAt) return null;
  const diffMs = expiresAt.getTime() - Date.now();
  if (diffMs <= 0) return 0;
  return Math.max(1, Math.ceil(diffMs / DAY_MS));
}

export async function resolveEffectiveProExpiry(
  userId: string,
  currentProExpiresAt: Date | null
): Promise<Date | null> {
  const now = new Date();

  const [activeWithExpiry, activeNoExpiry] = await Promise.all([
    prisma.subscription.findFirst({
      where: {
        userId,
        status: SubscriptionStatus.ACTIVE,
        endsAt: { gt: now },
      },
      orderBy: { endsAt: "desc" },
      select: { endsAt: true },
    }),
    prisma.subscription.findFirst({
      where: {
        userId,
        status: SubscriptionStatus.ACTIVE,
        endsAt: null,
      },
      select: { id: true },
    }),
  ]);

  if (activeNoExpiry) return null;
  if (!activeWithExpiry?.endsAt) return currentProExpiresAt;

  if (!currentProExpiresAt) return activeWithExpiry.endsAt;
  return currentProExpiresAt.getTime() > activeWithExpiry.endsAt.getTime()
    ? currentProExpiresAt
    : activeWithExpiry.endsAt;
}
