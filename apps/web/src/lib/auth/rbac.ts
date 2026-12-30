import { NextRequest } from "next/server";
import type { PermissionCode, RoleCode } from "@dairyflow/shared";
import { ROLES } from "@dairyflow/shared";
import { AppError } from "@/lib/api-response";
import { verifyAccessToken, type AccessTokenPayload } from "./jwt";

export const ACCESS_COOKIE_NAME = "df_access_token";
export const REFRESH_COOKIE_NAME = "df_refresh_token";

export interface AuthContext {
  userId: string;
  fullName: string;
  roles: RoleCode[];
  permissions: PermissionCode[];
  appType: "WEB" | "STAFF_MOBILE" | "DISTRIBUTOR_MOBILE";
  distributorId: string | null;
  centerId: string | null;
}

export function extractBearerOrCookieToken(req: NextRequest): string | null {
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  const cookieToken = req.cookies.get(ACCESS_COOKIE_NAME)?.value;
  return cookieToken ?? null;
}

export async function requireAuth(req: NextRequest): Promise<AuthContext> {
  const token = extractBearerOrCookieToken(req);
  if (!token) {
    throw new AppError("UNAUTHORIZED", "Authentication required", 401);
  }

  try {
    const payload: AccessTokenPayload = await verifyAccessToken(token);
    if (!payload.sub) {
      throw new AppError("UNAUTHORIZED", "Invalid token subject", 401);
    }

    return {
      userId: payload.sub,
      fullName: payload.fullName,
      roles: payload.roles ?? [],
      permissions: payload.permissions ?? [],
      appType: payload.appType ?? "WEB",
      distributorId: payload.distributorId ?? null,
      centerId: payload.centerId ?? null,
    };
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError("UNAUTHORIZED", "Invalid or expired access token", 401);
  }
}

export function requirePermission(ctx: AuthContext, permission: PermissionCode): void {
  if (ctx.roles.includes(ROLES.SUPER_ADMIN)) return;
  if (!ctx.permissions.includes(permission)) {
    throw new AppError(
      "FORBIDDEN",
      `Missing required permission: ${permission}`,
      403
    );
  }
}

export function requireAnyRole(ctx: AuthContext, allowedRoles: RoleCode[]): void {
  if (ctx.roles.includes(ROLES.SUPER_ADMIN)) return;
  const hasRole = ctx.roles.some((r) => allowedRoles.includes(r));
  if (!hasRole) {
    throw new AppError("FORBIDDEN", "Insufficient role privileges", 403);
  }
}

/**
 * Enforces strict tenant/distributor isolation for Distributor Mobile & Portal users.
 * Returns the distributorId to filter by, or null if the user has plant-wide access.
 */
export function getDistributorScope(ctx: AuthContext): string | null {
  if (ctx.roles.includes(ROLES.DISTRIBUTOR) && !ctx.roles.includes(ROLES.SUPER_ADMIN)) {
    if (!ctx.distributorId) {
      throw new AppError("FORBIDDEN", "Distributor account is not linked to a distributor profile", 403);
    }
    return ctx.distributorId;
  }
  return null;
}
