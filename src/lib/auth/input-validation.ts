const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const SQL_LIKE_RE =
  /(--|\/\*|\*\/|;|\b(select|insert|update|delete|drop|union|alter|create|truncate|exec|declare)\b)/i;

export function normalizeEmail(value: unknown): string {
  return String(value || "")
    .toLowerCase()
    .trim();
}

export function normalizeName(value: unknown): string {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizePassword(value: unknown): string {
  return String(value || "");
}

export function isValidEmail(value: string): boolean {
  return value.length >= 5 && value.length <= 254 && EMAIL_RE.test(value);
}

export function isSafeForAuthFields(value: string): boolean {
  if (!value) return false;
  if (value.includes("\0")) return false;
  return !SQL_LIKE_RE.test(value);
}
