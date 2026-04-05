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
