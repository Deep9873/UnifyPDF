import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { enforceUsageLimitForRequest } from "@/lib/usage/anonymous-limit";
import { getUserFromSession } from "@/lib/auth/session";
import { getPlanMaxUploadBytes, getPlanMaxUploadError } from "@/lib/server/upload-limits";
import { resolveToolAccessPlan } from "@/lib/subscription/tool-access";

const UPLOAD_DIR = path.join(process.cwd(), "uploads");
const FILE_RETENTION_MS = 30 * 60 * 1000; // 30 minutes

// Ensure upload directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// POST /api/files/upload
export async function POST(req: NextRequest) {
    const usageBlocked = await enforceUsageLimitForRequest(req);
    if (usageBlocked) return usageBlocked;

    try {
        const formData = await req.formData();
        const file = formData.get("file") as File;

        if (!file) {
            return NextResponse.json({ error: "No file provided" }, { status: 400 });
        }

        const auth = await getUserFromSession(req);
        const plan = resolveToolAccessPlan({
            isAuthenticated: auth.ok,
            storedPlan: auth.ok ? auth.user.plan : "FREE",
        });
        const maxSize = getPlanMaxUploadBytes(plan, auth.ok);
        if (file.size > maxSize) {
            return NextResponse.json(
                { error: getPlanMaxUploadError(plan, auth.ok) },
                { status: 413 }
            );
        }

        const fileId = `${Date.now()}-${Math.random().toString(36).substring(2, 10)}`;
        const ext = path.extname(file.name);
        const filename = `${fileId}${ext}`;
        const filepath = path.join(UPLOAD_DIR, filename);

        const bytes = await file.arrayBuffer();
        fs.writeFileSync(filepath, Buffer.from(bytes));

        // Schedule auto-delete after 30 minutes
        setTimeout(() => {
            try {
                if (fs.existsSync(filepath)) {
                    fs.unlinkSync(filepath);
                    console.log(`Auto-deleted: ${filename}`);
                }
            } catch { }
        }, FILE_RETENTION_MS);

        return NextResponse.json({
            success: true,
            fileId,
            filename,
            originalName: file.name,
            size: file.size,
            expiresAt: new Date(Date.now() + FILE_RETENTION_MS).toISOString(),
        });
    } catch (error) {
        return NextResponse.json(
            { error: "Upload failed" },
            { status: 500 }
        );
    }
}

// GET /api/files/upload - Health check
export async function GET() {
    return NextResponse.json({ status: "ok", uploadDir: UPLOAD_DIR });
}
