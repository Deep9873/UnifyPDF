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
    await prisma.externalApiCall.create({
      data: {
        provider: params.provider,
        keyLabel: params.keyLabel,
        operation: params.operation,
        success: params.success,
        errorCode: params.errorCode || null,
      },
    });
  } catch (error) {
    console.error("Failed to record external API usage:", {
      provider: params.provider,
      keyLabel: params.keyLabel,
      operation: params.operation,
      success: params.success,
      errorCode: params.errorCode || null,
      error,
    });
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
