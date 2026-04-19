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

type StartExternalApiCallParams = {
  provider: "cloudmersive" | "adobe";
  keyLabel: string;
  operation: string;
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

export async function startExternalApiCall(
  params: StartExternalApiCallParams
): Promise<string | null> {
  try {
    const row = await prisma.externalApiCall.create({
      data: {
        provider: params.provider,
        keyLabel: params.keyLabel,
        operation: params.operation,
        success: false,
        errorCode: "started",
      },
      select: {
        id: true,
      },
    });

    return row.id;
  } catch (error) {
    console.error("Failed to record external API start event:", {
      provider: params.provider,
      keyLabel: params.keyLabel,
      operation: params.operation,
      error,
    });
    return null;
  }
}

export async function finishExternalApiCall(params: {
  callId: string | null;
  provider: "cloudmersive" | "adobe";
  keyLabel: string;
  operation: string;
  success: boolean;
  errorCode?: string | null;
}): Promise<void> {
  if (!params.callId) {
    await recordExternalApiCall({
      provider: params.provider,
      keyLabel: params.keyLabel,
      operation: params.operation,
      success: params.success,
      errorCode: params.errorCode || null,
    });
    return;
  }

  try {
    await prisma.externalApiCall.update({
      where: { id: params.callId },
      data: {
        success: params.success,
        errorCode: params.errorCode || null,
      },
    });
  } catch (error) {
    console.error("Failed to finish external API usage event:", {
      callId: params.callId,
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

export async function getMonthlyProviderUsageByKey(
  provider: "cloudmersive" | "adobe",
  keyLabels: string[]
): Promise<Map<string, number>> {
  const usage = new Map<string, number>();

  if (!keyLabels.length) {
    return usage;
  }

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  try {
    const rows = await prisma.externalApiCall.groupBy({
      by: ["keyLabel"],
      where: {
        provider,
        keyLabel: {
          in: keyLabels,
        },
        createdAt: {
          gte: monthStart,
        },
      },
      _count: {
        _all: true,
      },
    });

    for (const row of rows) {
      usage.set(row.keyLabel, row._count._all);
    }
  } catch (error) {
    console.error("Failed to read external API monthly usage:", {
      provider,
      keyLabels,
      error,
    });
  }

  return usage;
}
