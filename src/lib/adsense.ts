function stripPrefixes(value: string): string {
  return value.trim().replace(/^ca-/, "").replace(/^pub-/, "");
}

export function getAdsensePublisherNumericId(raw?: string | null): string | null {
  const cleaned = stripPrefixes(raw || "").replace(/[^\d]/g, "");
  return cleaned || null;
}

export function getAdsenseClientId(raw?: string | null): string | null {
  const numeric = getAdsensePublisherNumericId(raw);
  return numeric ? `ca-pub-${numeric}` : null;
}

export function getAdsenseAdsTxtPublisherId(raw?: string | null): string | null {
  const numeric = getAdsensePublisherNumericId(raw);
  return numeric ? `pub-${numeric}` : null;
}
