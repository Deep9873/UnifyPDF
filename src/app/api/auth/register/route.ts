import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { signJwt } from "@/lib/auth/jwt";
import { isDisposableEmail } from "@/lib/auth/disposable-email";
import { AdminRole, AuthProvider, Plan, UserStatus } from "@prisma/client";
import {
    isSafeForAuthFields,
    isValidEmail,
    normalizeEmail,
    normalizeName,
    normalizePassword,
} from "@/lib/auth/input-validation";

// POST /api/auth/register
export async function POST(req: NextRequest) {
    try {
        const payload = await req.json().catch(() => null);
        const email = normalizeEmail(payload?.email);
        const password = normalizePassword(payload?.password);
        const name = normalizeName(payload?.name);

        if (!email || !password || !name) {
            return NextResponse.json(
                { error: "Email, password, and name are required" },
                { status: 400 }
            );
        }

        if (!isValidEmail(email) || !isSafeForAuthFields(email)) {
            return NextResponse.json(
                { error: "Please enter a valid email address." },
                { status: 400 }
            );
        }

        if (!isSafeForAuthFields(name) || name.length < 2 || name.length > 80) {
            return NextResponse.json(
                { error: "Name must be between 2 and 80 characters." },
                { status: 400 }
            );
        }

        if (password.length < 8) {
            return NextResponse.json(
                { error: "Password must be at least 8 characters" },
                { status: 400 }
            );
        }
        if (password.length > 128) {
            return NextResponse.json(
                { error: "Password is too long." },
                { status: 400 }
            );
        }

        const normalizedEmail = email;
        if (isDisposableEmail(normalizedEmail)) {
            return NextResponse.json(
                { error: "Temporary/disposable email addresses are not allowed." },
                { status: 400 }
            );
        }

        const existing = await prisma.user.findUnique({
            where: { email: normalizedEmail },
            select: { id: true },
        });

        if (existing) {
            return NextResponse.json(
                { error: "Email is already registered" },
                { status: 409 }
            );
        }

        const hashedPassword = await bcrypt.hash(password, 12);
        const user = await prisma.user.create({
            data: {
                email: normalizedEmail,
                name,
                password: hashedPassword,
                provider: AuthProvider.EMAIL,
                plan: Plan.FREE,
                status: UserStatus.ACTIVE,
                adminRole: AdminRole.NONE,
            },
        });

        const token = signJwt({
            userId: user.id,
            email: user.email,
            role: String(user.adminRole),
            plan: user.plan,
        });

        await prisma.session.create({
            data: {
                userId: user.id,
                token,
                expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip"),
                userAgent: req.headers.get("user-agent"),
            },
        });

        const response = NextResponse.json({
            success: true,
            message: "Account created successfully",
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                plan: user.plan,
                adminRole: user.adminRole,
            },
            token,
        });

        const isHttps =
            req.nextUrl.protocol === "https:" ||
            req.headers.get("x-forwarded-proto") === "https";

        response.cookies.set("token", token, {
            httpOnly: true,
            secure: isHttps,
            sameSite: "lax",
            path: "/",
            maxAge: 7 * 24 * 60 * 60,
        });

        return response;
    } catch (error) {
        console.error("Register error:", error);
        const message =
            process.env.NODE_ENV === "development" && error instanceof Error
                ? error.message
                : "Internal server error";
        return NextResponse.json(
            { error: message },
            { status: 500 }
        );
    }
}
