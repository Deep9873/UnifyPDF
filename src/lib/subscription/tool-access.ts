export type StoredPlan = "FREE" | "PRO" | null | undefined;

type ResolveToolAccessPlanOptions = {
  isAuthenticated: boolean;
  storedPlan?: StoredPlan;
};

export function resolveToolAccessPlan({
  isAuthenticated,
  storedPlan,
}: ResolveToolAccessPlanOptions): "FREE" | "PRO" {
  if (isAuthenticated) {
    return "PRO";
  }

  return storedPlan === "PRO" ? "PRO" : "FREE";
}

export function hasPremiumToolAccess(options: ResolveToolAccessPlanOptions): boolean {
  return resolveToolAccessPlan(options) === "PRO";
}
