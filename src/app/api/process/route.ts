import { NextRequest, NextResponse } from "next/server";
import { enforceUsageLimitForRequest } from "@/lib/usage/anonymous-limit";

// Rate limiting store (in-memory for demo, use Redis in production)
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_REQUESTS = 100;

function getRateLimit(ip: string) {
    const now = Date.now();
    const entry = rateLimitStore.get(ip);

    if (!entry || now > entry.resetAt) {
        rateLimitStore.set(ip, { count: 1, resetAt: now + WINDOW_MS });
        return { allowed: true, remaining: MAX_REQUESTS - 1 };
    }

    entry.count++;
    if (entry.count > MAX_REQUESTS) {
        return { allowed: false, remaining: 0 };
    }

    return { allowed: true, remaining: MAX_REQUESTS - entry.count };
}

// POST /api/process - Generic processing endpoint
export async function POST(req: NextRequest) {
    const usageBlocked = await enforceUsageLimitForRequest(req);
    if (usageBlocked) return usageBlocked;

    const ip = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown";
    const { allowed, remaining } = getRateLimit(ip);

    if (!allowed) {
        return NextResponse.json(
            { error: "Rate limit exceeded. Try again later." },
            {
                status: 429,
                headers: {
                    "X-RateLimit-Limit": String(MAX_REQUESTS),
                    "X-RateLimit-Remaining": String(remaining),
                },
            }
        );
    }

    try {
        const body = await req.json();
        const { tool, options } = body;

        if (!tool) {
            return NextResponse.json({ error: "Tool type required" }, { status: 400 });
        }

        // In production: process file based on tool type
        // For now, return success response
        return NextResponse.json({
            success: true,
            tool,
            message: `${tool} processing completed`,
            processedAt: new Date().toISOString(),
        }, {
            headers: {
                "X-RateLimit-Limit": String(MAX_REQUESTS),
                "X-RateLimit-Remaining": String(remaining),
            },
        });
    } catch (error) {
        return NextResponse.json(
            { error: "Processing failed" },
            { status: 500 }
        );
    }
}
