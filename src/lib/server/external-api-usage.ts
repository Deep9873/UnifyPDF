import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import {
  getAdobeMonthlyLimit,
  getCloudmersiveMonthlyLimit,
  getProviderKeyConfigs,
} from "@/lib/server/provider-config";

type RecordExternalApiCallParams = {
  provider: "cloudmersive" | "adobe";
  keyLabel: string;
  operation: string;
  success: boolean;
  errorCode?: string | null;
};

export async function recordExternalApiCall(
  params: RecordExternalApiCallParams
): Promise<void> {
  try {
    await prisma.$executeRaw`
      INSERT INTO "external_api_calls" ("id", "provider", "keyLabel", "operation", "success", "errorCode")
      VALUES (
        ${randomUUID()},
        ${params.provider},
        ${params.keyLabel},
        ${params.operation},
        ${params.success},
        ${params.errorCode || null}
      )
    `;
  } catch (error) {
    console.error("Failed to record external API usage:", error);
  }
}

export function getProviderMonthlyLimit(provider: string): number | null {
  if (provider === "cloudmersive") return getCloudmersiveMonthlyLimit();
  if (provider === "adobe") return getAdobeMonthlyLimit();
  return null;
}

type ConfiguredExternalApiKey = {
  provider: "cloudmersive" | "adobe";
  keyLabel: string;
  monthlyLimit: number | null;
};

export function getConfiguredExternalApiKeys(): ConfiguredExternalApiKey[] {
  return getProviderKeyConfigs().map((item) => ({
    provider: item.provider,
    keyLabel: item.keyLabel,
    monthlyLimit: item.monthlyLimit,
  }));
}
