import { NextRequest, NextResponse } from "next/server";
import { withAdminAuth } from "@/lib/admin/api";
import { ADMIN_PERMISSIONS, ROLE_PERMISSIONS } from "@/lib/admin/permissions";

export async function GET(req: NextRequest) {
  return withAdminAuth(req, ADMIN_PERMISSIONS.dashboardRead, async (actor) => {
    return NextResponse.json({
      id: actor.id,
      email: actor.email,
      role: actor.role,
      permissions: ROLE_PERMISSIONS[actor.role],
    });
  });
}

