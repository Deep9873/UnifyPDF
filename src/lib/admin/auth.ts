import { AdminRole, UserStatus } from "@prisma/client";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyJwt } from "@/lib/auth/jwt";
import { AdminPermission, hasAdminPermission } from "@/lib/admin/permissions";

export type AdminActor = {
  id: string;
  email: string;
  role: AdminRole;
};

export type AdminAuthResult =
  | { ok: true; actor: AdminActor }
  | { ok: false; status: number; error: string };

function getTokenFromRequest(req: NextRequest): string | null {
  const fromCookie = req.cookies.get("token")?.value;
  if (fromCookie) return fromCookie;

  const authHeader = req.headers.get("authorization");
  if (!authHeader?.toLowerCase().startsWith("bearer ")) return null;
  return authHeader.slice(7).trim();
}

export async function requireAdmin(
  req: NextRequest,
  permission?: AdminPermission
): Promise<AdminAuthResult> {
  const token = getTokenFromRequest(req);
  if (!token) {
    return { ok: false, status: 401, error: "Authentication required." };
  }

  const payload = verifyJwt(token);
  if (!payload?.userId) {
    return { ok: false, status: 401, error: "Invalid token." };
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      email: true,
      adminRole: true,
      status: true,
    },
  });

  if (!user || user.status !== UserStatus.ACTIVE) {
    return { ok: false, status: 403, error: "Account is not active." };
  }

  if (user.adminRole === AdminRole.NONE) {
    return { ok: false, status: 403, error: "Admin role required." };
  }

  if (permission && !hasAdminPermission(user.adminRole, permission)) {
    return { ok: false, status: 403, error: "Insufficient permissions." };
  }

  return {
    ok: true,
    actor: {
      id: user.id,
      email: user.email,
      role: user.adminRole,
    },
  };
}

