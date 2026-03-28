export const Plan = {
  FREE: "FREE",
  PRO: "PRO",
} as const;
export type Plan = (typeof Plan)[keyof typeof Plan];

export const AuthProvider = {
  EMAIL: "EMAIL",
  GOOGLE: "GOOGLE",
} as const;
export type AuthProvider = (typeof AuthProvider)[keyof typeof AuthProvider];

export const AdminRole = {
  NONE: "NONE",
  SUPER_ADMIN: "SUPER_ADMIN",
  FINANCE_ADMIN: "FINANCE_ADMIN",
  SUPPORT_ADMIN: "SUPPORT_ADMIN",
  CONTENT_ADMIN: "CONTENT_ADMIN",
  DEVELOPER_ADMIN: "DEVELOPER_ADMIN",
} as const;
export type AdminRole = (typeof AdminRole)[keyof typeof AdminRole];

export const UserStatus = {
  ACTIVE: "ACTIVE",
  SUSPENDED: "SUSPENDED",
  BANNED: "BANNED",
} as const;
export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];

export const SubscriptionStatus = {
  ACTIVE: "ACTIVE",
  CANCELED: "CANCELED",
  PAST_DUE: "PAST_DUE",
  TRIALING: "TRIALING",
  INCOMPLETE: "INCOMPLETE",
} as const;
export type SubscriptionStatus = (typeof SubscriptionStatus)[keyof typeof SubscriptionStatus];

export const PaymentStatus = {
  SUCCEEDED: "SUCCEEDED",
  FAILED: "FAILED",
  REFUNDED: "REFUNDED",
  PENDING: "PENDING",
} as const;
export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

export const ProcessingStatus = {
  PROCESSING: "PROCESSING",
  COMPLETED: "COMPLETED",
  FAILED: "FAILED",
  DELETED: "DELETED",
} as const;
export type ProcessingStatus = (typeof ProcessingStatus)[keyof typeof ProcessingStatus];

export const AnnouncementType = {
  INFO: "INFO",
  WARNING: "WARNING",
  SUCCESS: "SUCCESS",
  CRITICAL: "CRITICAL",
} as const;
export type AnnouncementType = (typeof AnnouncementType)[keyof typeof AnnouncementType];

export const NotificationChannel = {
  EMAIL: "EMAIL",
  PUSH: "PUSH",
  IN_APP: "IN_APP",
} as const;
export type NotificationChannel = (typeof NotificationChannel)[keyof typeof NotificationChannel];

export const ScheduledTaskStatus = {
  ACTIVE: "ACTIVE",
  PAUSED: "PAUSED",
  FAILED: "FAILED",
} as const;
export type ScheduledTaskStatus =
  (typeof ScheduledTaskStatus)[keyof typeof ScheduledTaskStatus];

export const SupportTicketStatus = {
  CREATED: "CREATED",
  IN_PROGRESS: "IN_PROGRESS",
  RESOLVED: "RESOLVED",
} as const;
export type SupportTicketStatus =
  (typeof SupportTicketStatus)[keyof typeof SupportTicketStatus];

export const SupportTicketSenderType = {
  USER: "USER",
  ADMIN: "ADMIN",
} as const;
export type SupportTicketSenderType =
  (typeof SupportTicketSenderType)[keyof typeof SupportTicketSenderType];
