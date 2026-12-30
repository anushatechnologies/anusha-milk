import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/rbac";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    const user = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: {
        id: true,
        email: true,
        phone: true,
        fullName: true,
        lastLoginAt: true,
        employee: { select: { id: true, employeeCode: true, designation: true } },
        distributor: { select: { id: true, code: true, businessName: true, creditLimit: true, outstandingBalance: true } },
        managedCenters: { select: { id: true, code: true, name: true } },
      },
    });

    return ok({
      ...user,
      roles: auth.roles,
      permissions: auth.permissions,
      appType: auth.appType,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
