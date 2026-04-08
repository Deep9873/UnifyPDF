export type ProviderKeyConfig = {
  provider: "cloudmersive" | "adobe";
  keyLabel: string;
  value: string;
  monthlyLimit: number | null;
};

function parseLimit(rawValue: string | undefined, fallback: number) {
  const parsed = Number(rawValue || fallback);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
}

export function getCloudmersiveMonthlyLimit() {
  return parseLimit(process.env.CLOUDMERSIVE_MONTHLY_LIMIT, 800);
}

export function getAdobeMonthlyLimit() {
  return parseLimit(process.env.ADOBE_PDF_SERVICES_MONTHLY_LIMIT, 500);
}

export function getCloudmersiveApiKeys() {
  const keys = [process.env.CLOUDMERSIVE_API_KEY, process.env.CLOUDMERSIVE_API_KEYS]
    .flatMap((value) => String(value || "").split(","))
    .map((value) => value.trim())
    .filter(Boolean);

  return Array.from(new Set(keys)).map((value) => ({
    provider: "cloudmersive" as const,
    value,
    keyLabel: `cm-${value.slice(-6)}`,
    monthlyLimit: getCloudmersiveMonthlyLimit(),
  }));
}

export function getAdobeCredentials() {
  const pairs = [
    {
      clientId: process.env.ADOBE_PDF_SERVICES_CLIENT_ID?.trim(),
      clientSecret: process.env.ADOBE_PDF_SERVICES_CLIENT_SECRET?.trim(),
      keyLabelPrefix: "adobe-1",
    },
    {
      clientId: process.env.ADOBE_PDF_SERVICES_CLIENT_ID_2?.trim(),
      clientSecret: process.env.ADOBE_PDF_SERVICES_CLIENT_SECRET_2?.trim(),
      keyLabelPrefix: "adobe-2",
    },
  ].filter((item) => item.clientId && item.clientSecret) as Array<{
    clientId: string;
    clientSecret: string;
    keyLabelPrefix: string;
  }>;

  return pairs.map((item) => ({
    provider: "adobe" as const,
    clientId: item.clientId,
    clientSecret: item.clientSecret,
    keyLabel: `${item.keyLabelPrefix}-${item.clientId.slice(-6)}`,
    monthlyLimit: getAdobeMonthlyLimit(),
  }));
}

export function getProviderKeyConfigs(): ProviderKeyConfig[] {
  return [
    ...getCloudmersiveApiKeys().map((item) => ({
      provider: item.provider,
      keyLabel: item.keyLabel,
      value: item.value,
      monthlyLimit: item.monthlyLimit,
    })),
    ...getAdobeCredentials().map((item) => ({
      provider: item.provider,
      keyLabel: item.keyLabel,
      value: item.clientId,
      monthlyLimit: item.monthlyLimit,
    })),
  ];
}
