import { createHash, randomUUID } from "crypto";
import type { PermissionCode, RoleCode } from "@dairyflow/shared";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api-response";
import { verifyPassword } from "@/lib/auth/password";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "@/lib/auth/jwt";
import { recordAuditLog } from "@/lib/audit";

function hashToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

export interface AuthSessionResult {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    fullName: string;
    email: string | null;
    phone: string;
    roles: RoleCode[];
    permissions: PermissionCode[];
    distributorId: string | null;
    centerId: string | null;
  };
}

async function buildUserAuthProfile(userId: string) {
  const user = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    include: {
      userRoles: {
        include: {
          role: {
            include: {
              rolePermissions: {
                include: { permission: true },
              },
            },
          },
        },
      },
      distributor: { select: { id: true } },
      managedCenters: { select: { id: true }, take: 1 },
    },
  });

  if (!user || !user.isActive) {
    throw new AppError("UNAUTHORIZED", "Account is inactive or not found", 401);
  }

  const roles = user.userRoles.map((ur) => ur.role.code as RoleCode);
  const permSet = new Set<PermissionCode>();
  for (const ur of user.userRoles) {
    for (const rp of ur.role.rolePermissions) {
      permSet.add(rp.permission.code as PermissionCode);
    }
  }

  return {
    user,
    roles,
    permissions: Array.from(permSet),
    distributorId: user.distributor?.id ?? null,
    centerId: user.managedCenters[0]?.id ?? null,
  };
}

export async function loginWithCredentials(params: {
  identifier: string;
  password: string;
  appType: "WEB" | "STAFF_MOBILE" | "DISTRIBUTOR_MOBILE";
  deviceId?: string;
  ipAddress?: string | null;
}): Promise<AuthSessionResult> {
  const normalized = params.identifier.trim();
  const user = await prisma.user.findFirst({
    where: {
      deletedAt: null,
      OR: [{ email: normalized.toLowerCase() }, { phone: normalized }],
    },
  });

  if (!user || !user.isActive) {
    throw new AppError("INVALID_CREDENTIALS", "Invalid email/phone or password", 401);
  }

  const valid = await verifyPassword(params.password, user.passwordHash);
  if (!valid) {
    await recordAuditLog({
      userId: user.id,
      action: "LOGIN_FAILED",
      entityType: "User",
      entityId: user.id,
      metadata: { appType: params.appType },
      ipAddress: params.ipAddress,
    });
    throw new AppError("INVALID_CREDENTIALS", "Invalid email/phone or password", 401);
  }

  const profile = await buildUserAuthProfile(user.id);
  const familyId = randomUUID();
  const tokenId = randomUUID();

  const accessToken = await signAccessToken({
    sub: user.id,
    fullName: user.fullName,
    roles: profile.roles,
    permissions: profile.permissions,
    appType: params.appType,
    distributorId: profile.distributorId,
    centerId: profile.centerId,
  });

  const refreshToken = await signRefreshToken({
    sub: user.id,
    familyId,
    tokenId,
    appType: params.appType,
  });

  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  await prisma.$transaction([
    prisma.refreshToken.create({
      data: {
        id: tokenId,
        userId: user.id,
        tokenHash: hashToken(refreshToken),
        familyId,
        appType: params.appType,
        deviceId: params.deviceId ?? null,
        expiresAt,
      },
    }),
    prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    }),
  ]);

  await recordAuditLog({
    userId: user.id,
    action: "LOGIN_SUCCESS",
    entityType: "User",
    entityId: user.id,
    metadata: { appType: params.appType, deviceId: params.deviceId ?? null },
    ipAddress: params.ipAddress,
  });

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      roles: profile.roles,
      permissions: profile.permissions,
      distributorId: profile.distributorId,
      centerId: profile.centerId,
    },
  };
}

export async function rotateRefreshToken(
  rawRefreshToken: string,
  ipAddress?: string | null
): Promise<AuthSessionResult> {
  const payload = await verifyRefreshToken(rawRefreshToken).catch(() => {
    throw new AppError("UNAUTHORIZED", "Invalid or expired refresh token", 401);
  });

  const tokenHash = hashToken(rawRefreshToken);
  const existing = await prisma.refreshToken.findUnique({
    where: { tokenHash },
  });

  if (!existing) {
    throw new AppError("UNAUTHORIZED", "Refresh token not recognized", 401);
  }

  // Reuse detection: if already revoked, revoke entire family immediately
  if (existing.revokedAt || existing.expiresAt < new Date()) {
    await prisma.refreshToken.updateMany({
      where: { familyId: existing.familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await recordAuditLog({
      userId: existing.userId,
      action: "REFRESH_TOKEN_REUSE_DETECTED",
      entityType: "RefreshToken",
      entityId: existing.id,
      ipAddress,
    });
    throw new AppError("UNAUTHORIZED", "Refresh token revoked or expired", 401);
  }

  const profile = await buildUserAuthProfile(existing.userId);
  const newTokenId = randomUUID();

  const accessToken = await signAccessToken({
    sub: profile.user.id,
    fullName: profile.user.fullName,
    roles: profile.roles,
    permissions: profile.permissions,
    appType: existing.appType,
    distributorId: profile.distributorId,
    centerId: profile.centerId,
  });

  const newRefreshToken = await signRefreshToken({
    sub: profile.user.id,
    familyId: existing.familyId,
    tokenId: newTokenId,
    appType: existing.appType,
  });

  await prisma.$transaction([
    prisma.refreshToken.update({
      where: { id: existing.id },
      data: { revokedAt: new Date() },
    }),
    prisma.refreshToken.create({
      data: {
        id: newTokenId,
        userId: profile.user.id,
        tokenHash: hashToken(newRefreshToken),
        familyId: existing.familyId,
        appType: existing.appType,
        deviceId: existing.deviceId,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    }),
  ]);

  return {
    accessToken,
    refreshToken: newRefreshToken,
    user: {
      id: profile.user.id,
      fullName: profile.user.fullName,
      email: profile.user.email,
      phone: profile.user.phone,
      roles: profile.roles,
      permissions: profile.permissions,
      distributorId: profile.distributorId,
      centerId: profile.centerId,
    },
  };
}

export async function revokeRefreshToken(rawRefreshToken: string): Promise<void> {
  const tokenHash = hashToken(rawRefreshToken);
  const existing = await prisma.refreshToken.findUnique({ where: { tokenHash } });
  if (existing) {
    await prisma.refreshToken.updateMany({
      where: { familyId: existing.familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
