export function parsePageList(input: string, totalPages: number): number[] {
  const tokens = input
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  const pages = new Set<number>();

  for (const token of tokens) {
    if (token.includes("-")) {
      const [startRaw, endRaw] = token.split("-").map((v) => Number(v.trim()));
      if (!Number.isFinite(startRaw) || !Number.isFinite(endRaw)) continue;
      const start = Math.max(1, Math.min(totalPages, Math.floor(startRaw)));
      const end = Math.max(1, Math.min(totalPages, Math.floor(endRaw)));
      const low = Math.min(start, end);
      const high = Math.max(start, end);
      for (let i = low; i <= high; i += 1) pages.add(i);
    } else {
      const page = Number(token);
      if (!Number.isFinite(page)) continue;
      const safe = Math.max(1, Math.min(totalPages, Math.floor(page)));
      pages.add(safe);
    }
  }

  return Array.from(pages).sort((a, b) => a - b);
}

