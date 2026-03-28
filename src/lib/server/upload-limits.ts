import { FREE_PLAN_LIMITS, PRO_PLAN_LIMITS } from "@/lib/constants";
import { resolveToolAccessPlan } from "@/lib/subscription/tool-access";

export type PlanLike = "FREE" | "PRO" | null | undefined;

export function getPlanMaxUploadBytes(plan: PlanLike, isAuthenticated = false): number {
  const effectivePlan = resolveToolAccessPlan({ isAuthenticated, storedPlan: plan });
  return effectivePlan === "PRO" ? PRO_PLAN_LIMITS.maxFileSize : FREE_PLAN_LIMITS.maxFileSize;
}

export function getPlanMaxUploadMb(plan: PlanLike, isAuthenticated = false): number {
  return Math.floor(getPlanMaxUploadBytes(plan, isAuthenticated) / (1024 * 1024));
}

export function getPlanMaxUploadError(plan: PlanLike, isAuthenticated = false): string {
  const mb = getPlanMaxUploadMb(plan, isAuthenticated);
  return `File too large. Maximum supported size is ${mb}MB.`;
}
