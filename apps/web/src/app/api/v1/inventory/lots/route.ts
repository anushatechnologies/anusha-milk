import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "inventory:read");

    const lots = await prisma.inventoryLot.findMany({
      orderBy: [{ expiryDate: "asc" }, { createdAt: "asc" }],
      include: {
        location: { select: { code: true, name: true } },
        productVariant: { select: { sku: true, name: true, basePrice: true } },
      },
    });

    return ok(lots);
  } catch (err) {
    return handleApiError(err);
  }
}
