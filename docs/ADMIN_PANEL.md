# UnifyPDF Admin Panel

## Folder Structure

```text
src/
  app/
    admin/
      layout.tsx
      page.tsx
      users/page.tsx
      subscriptions/page.tsx
      files/page.tsx
      tools/page.tsx
      content/page.tsx
      security/page.tsx
      analytics/page.tsx
      notifications/page.tsx
      system/page.tsx
    api/
      admin/
        dashboard/overview/route.ts
        users/route.ts
        users/[id]/route.ts
        users/[id]/actions/route.ts
        subscriptions/route.ts
        files/overview/route.ts
        tools/settings/route.ts
        content/settings/route.ts
        security/overview/route.ts
        analytics/overview/route.ts
        analytics/export/route.ts
        notifications/broadcast/route.ts
        notifications/logs/route.ts
        system/settings/route.ts
        audit-logs/route.ts
  components/
    admin/
      admin-shell.tsx
      metric-card.tsx
      chart-card.tsx
  lib/
    prisma.ts
    auth/jwt.ts
    admin/
      api.ts
      auth.ts
      permissions.ts
      audit.ts
      rate-limit.ts
prisma/
  schema.prisma
docs/
  ADMIN_PANEL.md
```

## Security Design

- Route protection in `src/middleware.ts` for `/admin` and `/api/admin/*`.
- JWT validation in `src/lib/auth/jwt.ts`.
- RBAC and permission checks in `src/lib/admin/permissions.ts` and `src/lib/admin/auth.ts`.
- Per-request admin rate limiting in `src/lib/admin/rate-limit.ts`.
- Audit logs for mutating operations in `src/lib/admin/audit.ts`.
- Admin API routes require permission scopes through `withAdminAuth`.

## RBAC Roles

- `SUPER_ADMIN`
- `FINANCE_ADMIN`
- `SUPPORT_ADMIN`
- `CONTENT_ADMIN`
- `DEVELOPER_ADMIN`

Permissions are mapped in `ROLE_PERMISSIONS` and enforced server-side in every admin API route.

## Database Models Added

- `Subscription`, `Payment`, `StripeWebhookLog`
- `AuditLog`, `LoginAttempt`, `IpBlacklist`
- `ToolSetting`, `RateLimitPolicy`, `PricingPlan`, `Coupon`
- `FeatureFlag`, `SystemSetting`, `ScheduledTask`, `SystemMetric`
- `BlogPost`, `FaqItem`, `Testimonial`, `SiteContent`, `Announcement`
- `NotificationCampaign`, `EmailDeliveryLog`
- `ApiKey`, `FileLifecycleLog`
- Extended `User`, `Session`, `ProcessedFile`, `UsageLog`

## Setup Instructions

1. Install dependencies:
   - `npm install`
2. Generate Prisma client:
   - `npx prisma generate`
3. Run migrations:
   - `npx prisma migrate dev -n admin_panel_foundation`
4. Configure environment:
   - Copy `.env.example` to `.env`
   - Set `JWT_SECRET`, `DATABASE_URL`, Stripe keys, and optional `LIBREOFFICE_PATH`
5. Run app:
   - `npm run dev -- --webpack`

## Production Deployment Guide

1. Build and migrate:
   - `npm ci`
   - `npx prisma generate`
   - `npx prisma migrate deploy`
   - `npm run build`
2. Required env vars:
   - `DATABASE_URL`
   - `JWT_SECRET`
   - `STRIPE_SECRET_KEY`
   - `STRIPE_WEBHOOK_SECRET`
   - `NEXT_PUBLIC_APP_URL`
3. Security hardening:
   - Set secure cookies and HTTPS only in production
   - Rotate JWT secret and API keys regularly
   - Restrict admin origins with `ADMIN_ALLOWED_ORIGINS`
   - Forward trusted proxy headers for IP and rate limits
4. Scalability:
   - Move rate limiting and sessions to Redis
   - Run background jobs for email, cleanup, and backup triggers
   - Add read replicas for analytics-heavy queries
   - Stream audit logs to SIEM

