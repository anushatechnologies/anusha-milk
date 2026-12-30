import { describe, expect, it } from "vitest";
import { ROLES } from "@dairyflow/shared";
import { hashPassword, verifyPassword } from "../password";
import { signAccessToken, verifyAccessToken } from "../jwt";
import { getDistributorScope, requirePermission, type AuthContext } from "../rbac";
import { checkRateLimit } from "../../rate-limit";

describe("Phase 3 Auth, RBAC & Rate Limit", () => {
  it("hashes and verifies passwords with bcrypt", async () => {
    const hash = await hashPassword("DairyFlow@2026");
    expect(hash).not.toBe("DairyFlow@2026");
    expect(await verifyPassword("DairyFlow@2026", hash)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash)).toBe(false);
  });

  it("signs and verifies JWT access tokens", async () => {
    const token = await signAccessToken({
      sub: "user-123",
      fullName: "Rajesh Kulkarni",
      roles: [ROLES.PLANT_MANAGER],
      permissions: ["dashboard:read", "procurement:read"],
      appType: "WEB",
      distributorId: null,
      centerId: null,
    });

    const verified = await verifyAccessToken(token);
    expect(verified.sub).toBe("user-123");
    expect(verified.roles).toContain(ROLES.PLANT_MANAGER);
    expect(verified.permissions).toContain("procurement:read");
  });

  it("enforces RBAC permissions and allows SUPER_ADMIN bypass", () => {
    const qcUser: AuthContext = {
      userId: "u1",
      fullName: "QC",
      roles: [ROLES.QC_INSPECTOR],
      permissions: ["quality:read", "quality:approve"],
      appType: "STAFF_MOBILE",
      distributorId: null,
      centerId: null,
    };

    expect(() => requirePermission(qcUser, "quality:approve")).not.toThrow();
    expect(() => requirePermission(qcUser, "finance:post_payment")).toThrow(/Missing required permission/);

    const adminUser: AuthContext = {
      ...qcUser,
      roles: [ROLES.SUPER_ADMIN],
      permissions: [],
    };
    expect(() => requirePermission(adminUser, "finance:post_payment")).not.toThrow();
  });

  it("enforces strict distributor isolation", () => {
    const distCtx: AuthContext = {
      userId: "d1",
      fullName: "Sahyadri Dist",
      roles: [ROLES.DISTRIBUTOR],
      permissions: ["orders:read"],
      appType: "DISTRIBUTOR_MOBILE",
      distributorId: "dist-uuid-001",
      centerId: null,
    };

    expect(getDistributorScope(distCtx)).toBe("dist-uuid-001");

    const unlinkedDist: AuthContext = { ...distCtx, distributorId: null };
    expect(() => getDistributorScope(unlinkedDist)).toThrow(/not linked/);
  });

  it("rate limits repeated attempts within the window", async () => {
    const key = `test-rl-${Date.now()}`;
    const r1 = await checkRateLimit(key, 2, 60);
    const r2 = await checkRateLimit(key, 2, 60);
    const r3 = await checkRateLimit(key, 2, 60);

    expect(r1.allowed).toBe(true);
    expect(r2.allowed).toBe(true);
    expect(r3.allowed).toBe(false);
    expect(r3.remaining).toBe(0);
  });
});
