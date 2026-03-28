import { createHash, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserFromSession } from "@/lib/auth/session";

export const ANON_DEVICE_COOKIE = "unifypdf_device_id";
const ANON_LIMIT_SETTING_KEY = "anonymous_usage_limit";
const DEFAULT_LIMIT = 10;
const CONFIG_CACHE_TTL_MS = 60_000;

export type AnonymousUsageLimitConfig = {
  enabled: boolean;
  dailyLimit: number;
};

type AnonymousUsageStatus = {
  config: AnonymousUsageLimitConfig;
  deviceId: string;
  used: number;
  remaining: number | null;
  allowed: boolean;
};

function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

export function getDeviceIdFromRequest(req: NextRequest): string {
  const fromCookie = req.cookies.get(ANON_DEVICE_COOKIE)?.value?.trim();
  if (fromCookie) return fromCookie;

  const ip = getClientIp(req);
  const ua = req.headers.get("user-agent") || "unknown";
  const seed = `${ip}::${ua}`;
  return createHash("sha256").update(seed).digest("hex").slice(0, 48);
}

function normalizeConfig(raw: unknown): AnonymousUsageLimitConfig {
  if (!raw || typeof raw !== "object") {
    return { enabled: true, dailyLimit: DEFAULT_LIMIT };
  }
  const value = raw as Record<string, unknown>;
  const enabled = value.enabled !== false;
  const dailyLimitRaw = Number(value.dailyLimit ?? DEFAULT_LIMIT);
  const dailyLimit = Number.isFinite(dailyLimitRaw)
    ? Math.max(1, Math.min(1000, Math.floor(dailyLimitRaw)))
    : DEFAULT_LIMIT;
  return { enabled, dailyLimit };
}

let cachedAnonymousConfig: { value: AnonymousUsageLimitConfig; expiresAt: number } | null = null;

export async function getAnonymousUsageLimitConfig(): Promise<AnonymousUsageLimitConfig> {
  const now = Date.now();
  if (cachedAnonymousConfig && cachedAnonymousConfig.expiresAt > now) {
    return cachedAnonymousConfig.value;
  }

  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: ANON_LIMIT_SETTING_KEY },
      select: { value: true },
    });
    const config = normalizeConfig(setting?.value);
    cachedAnonymousConfig = {
      value: config,
      expiresAt: now + CONFIG_CACHE_TTL_MS,
    };
    return config;
  } catch (error) {
    console.error("Anonymous config fallback (DB unavailable):", error);
    // Fail-open for availability when database is temporarily unavailable.
    return { enabled: false, dailyLimit: DEFAULT_LIMIT };
  }
}

export async function getAnonymousUsageStatus(req: NextRequest): Promise<AnonymousUsageStatus> {
  const config = await getAnonymousUsageLimitConfig();
  const deviceId = getDeviceIdFromRequest(req);

  if (!config.enabled) {
    return {
      config,
      deviceId,
      used: 0,
      remaining: null,
      allowed: true,
    };
  }

  let used = 0;
  try {
    used = await prisma.usageLog.count({
      where: {
        userId: null,
        device: deviceId,
        createdAt: { gte: startOfToday() },
      },
    });
  } catch (error) {
    console.error("Anonymous usage fallback (DB unavailable):", error);
    return {
      config: { enabled: false, dailyLimit: config.dailyLimit },
      deviceId,
      used: 0,
      remaining: null,
      allowed: true,
    };
  }

  const remaining = Math.max(0, config.dailyLimit - used);
  return {
    config,
    deviceId,
    used,
    remaining,
    allowed: remaining > 0,
  };
}

export function attachAnonymousDeviceCookie(req: NextRequest, res: NextResponse): void {
  const existing = req.cookies.get(ANON_DEVICE_COOKIE)?.value?.trim();
  if (existing) return;

  const isHttps =
    req.nextUrl.protocol === "https:" ||
    req.headers.get("x-forwarded-proto") === "https";

  res.cookies.set(ANON_DEVICE_COOKIE, randomUUID(), {
    httpOnly: true,
    secure: isHttps,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

export async function enforceAnonymousLimit(
  req: NextRequest
): Promise<{ response: NextResponse | null; status: AnonymousUsageStatus }> {
  const status = await getAnonymousUsageStatus(req);
  if (status.allowed) {
    return { response: null, status };
  }

  const response = NextResponse.json(
    {
      error: "Daily anonymous limit reached. Please log in to continue with unlimited operations.",
      code: "ANON_DAILY_LIMIT_REACHED",
      requiresAuth: true,
      limit: status.config.dailyLimit,
      used: status.used,
      remaining: 0,
    },
    { status: 429 }
  );

  attachAnonymousDeviceCookie(req, response);
  return { response, status };
}

export async function enforceUsageLimitForRequest(
  req: NextRequest
): Promise<NextResponse | null> {
  const auth = await getUserFromSession(req);
  if (auth.ok) {
    return null;
  }
  const { response } = await enforceAnonymousLimit(req);
  return response;
}

export const ANON_USAGE_LIMIT_SETTING_KEY = ANON_LIMIT_SETTING_KEY;
