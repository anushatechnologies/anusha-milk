import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "tanks:read");

    const tanks = await prisma.milkTank.findMany({
      orderBy: { tankCode: "asc" },
      include: {
        temperatureLogs: { orderBy: { recordedAt: "desc" }, take: 3 },
      },
    });

    return ok(tanks);
  } catch (err) {
    return handleApiError(err);
  }
}
