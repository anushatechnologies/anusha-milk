import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { getDistributorScope, requireAuth, requirePermission } from "@/lib/auth/rbac";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "orders:read");
    const distScope = getDistributorScope(auth);

    const [variants, lots, customPrices] = await Promise.all([
      prisma.productVariant.findMany({
        where: { isActive: true, deletedAt: null },
        include: { product: { select: { name: true, category: true, shelfLifeDays: true } } },
        orderBy: { sku: "asc" },
      }),
      prisma.inventoryLot.groupBy({
        by: ["productVariantId"],
        where: {
          category: "FINISHED_GOOD",
          quantityAvailable: { gt: 0 },
          OR: [{ expiryDate: null }, { expiryDate: { gte: new Date() } }],
        },
        _sum: { quantityAvailable: true },
      }),
      distScope
        ? prisma.distributorPriceList.findMany({ where: { distributorId: distScope } })
        : Promise.resolve([]),
    ]);

    const stockMap = new Map(
      lots.map((l) => [l.productVariantId, Number(l._sum.quantityAvailable ?? 0)])
    );
    const priceMap = new Map(
      customPrices.map((p) => [p.productVariantId, Number(p.customPrice)])
    );

    const catalogue = variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      name: v.name,
      productName: v.product.name,
      category: v.product.category,
      shelfLifeDays: v.product.shelfLifeDays,
      packSize: Number(v.packSize),
      unit: v.unit,
      mrp: Number(v.mrp),
      unitPrice: priceMap.get(v.id) ?? Number(v.basePrice),
      gstPercent: Number(v.gstPercent),
      availableStock: stockMap.get(v.id) ?? 0,
    }));

    return ok(catalogue);
  } catch (err) {
    return handleApiError(err);
  }
}
