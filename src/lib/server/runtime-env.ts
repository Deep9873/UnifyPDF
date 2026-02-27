export function getEnvInt(
  key: string,
  fallback: number,
  min?: number,
  max?: number
): number {
  const raw = process.env[key];
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return fallback;
  const intVal = Math.floor(parsed);
  if (typeof min === "number" && intVal < min) return fallback;
  if (typeof max === "number" && intVal > max) return fallback;
  return intVal;
}

