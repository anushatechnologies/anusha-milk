import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "inventory:read");

    const horizon = new Date();
    horizon.setDate(horizon.getDate() + 3);

    const [expiringLots, lowPackaging] = await Promise.all([
      prisma.inventoryLot.findMany({
        where: { quantityAvailable: { gt: 0 }, expiryDate: { lte: horizon } },
        orderBy: { expiryDate: "asc" },
      }),
      prisma.packagingMaterial.findMany({
        where: { stockQty: { lte: prisma.packagingMaterial.fields.reorderLevel } },
      }).catch(() => []),
    ]);

    return ok({ expiringLots, lowPackaging });
  } catch (err) {
    return handleApiError(err);
  }
}
