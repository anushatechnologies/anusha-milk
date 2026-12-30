import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "ai:forecast");

    const forecasts = await prisma.aIForecast.findMany({
      orderBy: { forecastDate: "desc" },
      take: 50,
      include: {
        productVariant: { select: { sku: true, name: true } },
        distributor: { select: { businessName: true } },
      },
    });

    return ok(forecasts);
  } catch (err) {
    return handleApiError(err);
  }
}
