import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "ai:anomalies");

    const anomalies = await prisma.aIAnomaly.findMany({
      orderBy: { detectedAt: "desc" },
      take: 50,
    });

    return ok(anomalies);
  } catch (err) {
    return handleApiError(err);
  }
}
