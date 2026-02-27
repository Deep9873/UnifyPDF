import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { signJwt } from "@/lib/auth/jwt";
import { UserStatus } from "@prisma/client";
import {
    isSafeForAuthFields,
    isValidEmail,
    normalizeEmail,
    normalizePassword,
} from "@/lib/auth/input-validation";

// POST /api/auth/login
export async function POST(req: NextRequest) {
    try {
        const payload = await req.json().catch(() => null);
        const email = normalizeEmail(payload?.email);
        const password = normalizePassword(payload?.password);

        if (!email || !password) {
            return NextResponse.json(
                { error: "Email and password are required" },
                { status: 400 }
            );
        }

        if (!isValidEmail(email) || !isSafeForAuthFields(email)) {
            return NextResponse.json(
                { error: "Please enter a valid email address." },
                { status: 400 }
            );
        }

        if (password.length < 1 || password.length > 128) {
            return NextResponse.json(
                { error: "Invalid password input." },
                { status: 400 }
            );
        }

        const normalizedEmail = email;
        const user = await prisma.user.findUnique({
            where: { email: normalizedEmail },
        });

        if (!user || !user.password) {
            return NextResponse.json(
                { error: "Invalid email or password" },
                { status: 401 }
            );
        }

        if (user.status !== UserStatus.ACTIVE) {
            return NextResponse.json(
                { error: "Account is suspended or banned" },
                { status: 403 }
            );
        }

        let isValid = false;
        if (user.password.startsWith("$2")) {
            isValid = await bcrypt.compare(password, user.password);
        } else {
            isValid = user.password === password;
            if (isValid) {
                const upgradedHash = await bcrypt.hash(password, 12);
                await prisma.user.update({
                    where: { id: user.id },
                    data: { password: upgradedHash },
                });
            }
        }

        if (!isValid) {
            await prisma.loginAttempt.create({
                data: {
                    userId: user.id,
                    email: normalizedEmail,
                    ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip"),
                    userAgent: req.headers.get("user-agent"),
                    success: false,
                    reason: "invalid_password",
                },
            });
            return NextResponse.json(
                { error: "Invalid email or password" },
                { status: 401 }
            );
        }

        const token = signJwt({
            userId: user.id,
            email: user.email,
            role: String(user.adminRole),
            plan: user.plan,
        });

        await prisma.$transaction([
            prisma.user.update({
                where: { id: user.id },
                data: { lastLoginAt: new Date(), lastSeenAt: new Date() },
            }),
            prisma.session.create({
                data: {
                    userId: user.id,
                    token,
                    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                    ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip"),
                    userAgent: req.headers.get("user-agent"),
                },
            }),
            prisma.loginAttempt.create({
                data: {
                    userId: user.id,
                    email: normalizedEmail,
                    ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip"),
                    userAgent: req.headers.get("user-agent"),
                    success: true,
                },
            }),
        ]);

        const response = NextResponse.json({
            success: true,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                plan: user.plan,
                adminRole: user.adminRole,
                dailyUses: user.dailyUses,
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
        console.error("Login error:", error);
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
