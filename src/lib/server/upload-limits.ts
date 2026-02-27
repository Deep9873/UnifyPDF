import { FREE_PLAN_LIMITS, PRO_PLAN_LIMITS } from "@/lib/constants";

export type PlanLike = "FREE" | "PRO" | null | undefined;

export function getPlanMaxUploadBytes(plan: PlanLike): number {
  return plan === "PRO" ? PRO_PLAN_LIMITS.maxFileSize : FREE_PLAN_LIMITS.maxFileSize;
}

export function getPlanMaxUploadMb(plan: PlanLike): number {
  return Math.floor(getPlanMaxUploadBytes(plan) / (1024 * 1024));
}

export function getPlanMaxUploadError(plan: PlanLike): string {
  const mb = getPlanMaxUploadMb(plan);
  return `File too large. Maximum supported size is ${mb}MB.`;
}
