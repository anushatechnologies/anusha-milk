import { z } from "zod";

export const ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  PLANT_MANAGER: "PLANT_MANAGER",
  PROCUREMENT_OFFICER: "PROCUREMENT_OFFICER",
  QC_INSPECTOR: "QC_INSPECTOR",
  PRODUCTION_SUPERVISOR: "PRODUCTION_SUPERVISOR",
  INVENTORY_MANAGER: "INVENTORY_MANAGER",
  DISPATCH_OPERATOR: "DISPATCH_OPERATOR",
  ACCOUNTANT: "ACCOUNTANT",
  CENTER_MANAGER: "CENTER_MANAGER",
  DISTRIBUTOR: "DISTRIBUTOR",
} as const;

export type RoleCode = (typeof ROLES)[keyof typeof ROLES];

export const PERMISSIONS = [
  "dashboard:read",
  "farmers:read",
  "farmers:write",
  "centers:read",
  "centers:write",
  "procurement:read",
  "procurement:create",
  "quality:read",
  "quality:create",
  "quality:approve",
  "tanks:read",
  "tanks:write",
  "production:read",
  "production:create",
  "production:write",
  "production:approve",
  "packaging:read",
  "packaging:write",
  "inventory:read",
  "inventory:write",
  "inventory:adjust",
  "distributors:read",
  "distributors:write",
  "retailers:read",
  "retailers:write",
  "orders:read",
  "orders:create",
  "orders:approve",
  "orders:return",
  "dispatch:read",
  "dispatch:write",
  "dispatch:deliver",
  "finance:read",
  "finance:write",
  "finance:post_payment",
  "employees:read",
  "employees:write",
  "reports:read",
  "reports:export",
  "ai:assistant",
  "ai:query_financials",
  "ai:forecast",
  "ai:plan",
  "ai:anomalies",
  "ai:ocr",
  "settings:manage",
] as const;

export type PermissionCode = (typeof PERMISSIONS)[number];

export const CollectionShiftSchema = z.enum(["MORNING", "EVENING"]);
export const MilkTypeSchema = z.enum(["COW", "BUFFALO", "MIXED"]);
export const ProcurementSourceSchema = z.enum([
  "DIRECT_FARMER",
  "FARMER_VIA_CENTER",
  "CENTER_AGGREGATE",
]);

export const LoginRequestSchema = z.object({
  identifier: z.string().min(3, "Email or phone is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  deviceId: z.string().optional(),
  appType: z.enum(["WEB", "STAFF_MOBILE", "DISTRIBUTOR_MOBILE"]).default("WEB"),
});

export const RefreshTokenRequestSchema = z.object({
  refreshToken: z.string().min(10),
});
