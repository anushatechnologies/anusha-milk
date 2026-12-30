import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import type { PermissionCode, RoleCode } from "@dairyflow/shared";

export interface AccessTokenPayload extends JWTPayload {
  sub: string;
  fullName: string;
  roles: RoleCode[];
  permissions: PermissionCode[];
  appType: "WEB" | "STAFF_MOBILE" | "DISTRIBUTOR_MOBILE";
  distributorId?: string | null;
  centerId?: string | null;
}

export interface RefreshTokenPayload extends JWTPayload {
  sub: string;
  familyId: string;
  tokenId: string;
  appType: "WEB" | "STAFF_MOBILE" | "DISTRIBUTOR_MOBILE";
}

function getSecret(envVar: string, fallback: string): Uint8Array {
  const secret = process.env[envVar] || fallback;
  if (process.env.NODE_ENV === "production" && !process.env[envVar]) {
    throw new Error(`Missing required production secret: ${envVar}`);
  }
  return new TextEncoder().encode(secret);
}

const ACCESS_SECRET = () =>
  getSecret("JWT_ACCESS_SECRET", "dev-access-secret-change-in-production");
const REFRESH_SECRET = () =>
  getSecret("JWT_REFRESH_SECRET", "dev-refresh-secret-change-in-production");

export async function signAccessToken(payload: Omit<AccessTokenPayload, "iat" | "exp">): Promise<string> {
  const ttl = process.env.JWT_ACCESS_TTL || "15m";
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(ttl)
    .sign(ACCESS_SECRET());
}

export async function verifyAccessToken(token: string): Promise<AccessTokenPayload> {
  const { payload } = await jwtVerify(token, ACCESS_SECRET());
  return payload as AccessTokenPayload;
}

export async function signRefreshToken(payload: Omit<RefreshTokenPayload, "iat" | "exp">): Promise<string> {
  const ttl = process.env.JWT_REFRESH_TTL || "30d";
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(ttl)
    .sign(REFRESH_SECRET());
}

export async function verifyRefreshToken(token: string): Promise<RefreshTokenPayload> {
  const { payload } = await jwtVerify(token, REFRESH_SECRET());
  return payload as RefreshTokenPayload;
}
