import { AdminRole } from "@/lib/db/enums";

export const ADMIN_PERMISSIONS = {
  dashboardRead: "dashboard.read",
  usersRead: "users.read",
  usersWrite: "users.write",
  usersImpersonate: "users.impersonate",
  subscriptionsRead: "subscriptions.read",
  subscriptionsWrite: "subscriptions.write",
  revenueRead: "revenue.read",
  refundsWrite: "refunds.write",
  toolsRead: "tools.read",
  toolsWrite: "tools.write",
  contentRead: "content.read",
  contentWrite: "content.write",
  securityRead: "security.read",
  securityWrite: "security.write",
  analyticsRead: "analytics.read",
  notificationsSend: "notifications.send",
  ticketsRead: "tickets.read",
  ticketsWrite: "tickets.write",
  systemWrite: "system.write",
  auditRead: "audit.read",
  apiKeysWrite: "apikeys.write",
} as const;

export type AdminPermission =
  (typeof ADMIN_PERMISSIONS)[keyof typeof ADMIN_PERMISSIONS];

const allPermissions = Object.values(ADMIN_PERMISSIONS);

export const ROLE_PERMISSIONS: Record<AdminRole, AdminPermission[]> = {
  NONE: [],
  SUPER_ADMIN: allPermissions,
  FINANCE_ADMIN: [
    ADMIN_PERMISSIONS.dashboardRead,
    ADMIN_PERMISSIONS.subscriptionsRead,
    ADMIN_PERMISSIONS.subscriptionsWrite,
    ADMIN_PERMISSIONS.revenueRead,
    ADMIN_PERMISSIONS.refundsWrite,
    ADMIN_PERMISSIONS.ticketsRead,
    ADMIN_PERMISSIONS.ticketsWrite,
    ADMIN_PERMISSIONS.analyticsRead,
    ADMIN_PERMISSIONS.auditRead,
  ],
  SUPPORT_ADMIN: [
    ADMIN_PERMISSIONS.dashboardRead,
    ADMIN_PERMISSIONS.usersRead,
    ADMIN_PERMISSIONS.usersWrite,
    ADMIN_PERMISSIONS.usersImpersonate,
    ADMIN_PERMISSIONS.subscriptionsRead,
    ADMIN_PERMISSIONS.toolsRead,
    ADMIN_PERMISSIONS.securityRead,
    ADMIN_PERMISSIONS.ticketsRead,
    ADMIN_PERMISSIONS.ticketsWrite,
    ADMIN_PERMISSIONS.auditRead,
  ],
  CONTENT_ADMIN: [
    ADMIN_PERMISSIONS.dashboardRead,
    ADMIN_PERMISSIONS.contentRead,
    ADMIN_PERMISSIONS.contentWrite,
    ADMIN_PERMISSIONS.notificationsSend,
    ADMIN_PERMISSIONS.ticketsRead,
    ADMIN_PERMISSIONS.ticketsWrite,
    ADMIN_PERMISSIONS.analyticsRead,
  ],
  DEVELOPER_ADMIN: [
    ADMIN_PERMISSIONS.dashboardRead,
    ADMIN_PERMISSIONS.toolsRead,
    ADMIN_PERMISSIONS.toolsWrite,
    ADMIN_PERMISSIONS.securityRead,
    ADMIN_PERMISSIONS.securityWrite,
    ADMIN_PERMISSIONS.ticketsRead,
    ADMIN_PERMISSIONS.ticketsWrite,
    ADMIN_PERMISSIONS.analyticsRead,
    ADMIN_PERMISSIONS.systemWrite,
    ADMIN_PERMISSIONS.apiKeysWrite,
    ADMIN_PERMISSIONS.auditRead,
  ],
};

export function hasAdminPermission(
  role: AdminRole,
  permission: AdminPermission
): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}
