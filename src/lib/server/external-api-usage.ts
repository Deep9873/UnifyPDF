import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";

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

function getCloudmersiveMonthlyLimit(): number {
  const raw = Number(process.env.CLOUDMERSIVE_MONTHLY_LIMIT || 800);
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 800;
}

function getAdobeMonthlyLimit(): number {
  const raw = Number(process.env.ADOBE_PDF_SERVICES_MONTHLY_LIMIT || 500);
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 500;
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
  const keys: ConfiguredExternalApiKey[] = [];

  const cloudmersiveKeys = Array.from(
    new Set(
      [process.env.CLOUDMERSIVE_API_KEY, process.env.CLOUDMERSIVE_API_KEYS]
        .flatMap((value) => String(value || "").split(","))
        .map((value) => value.trim())
        .filter(Boolean)
    )
  );

  for (const apiKey of cloudmersiveKeys) {
    keys.push({
      provider: "cloudmersive",
      keyLabel: `cm-${apiKey.slice(-6)}`,
      monthlyLimit: getProviderMonthlyLimit("cloudmersive"),
    });
  }

  const adobeClientIds = [
    process.env.ADOBE_PDF_SERVICES_CLIENT_ID?.trim(),
    process.env.ADOBE_PDF_SERVICES_CLIENT_ID_2?.trim(),
  ].filter(Boolean) as string[];

  adobeClientIds.forEach((clientId, index) => {
    keys.push({
      provider: "adobe",
      keyLabel: `adobe-${index + 1}-${clientId.slice(-6)}`,
      monthlyLimit: getProviderMonthlyLimit("adobe"),
    });
  });

  return Array.from(
    new Map(keys.map((item) => [`${item.provider}:${item.keyLabel}`, item])).values()
  );
}
