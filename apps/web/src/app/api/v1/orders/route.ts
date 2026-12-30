import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { AppError, handleApiError, ok } from "@/lib/api-response";
import { getDistributorScope, requireAuth, requirePermission } from "@/lib/auth/rbac";
import { CreateOrderSchema, placeSalesOrder } from "@/server/modules/sales/sales.service";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "orders:read");
    const distScope = getDistributorScope(auth);

    const orders = await prisma.salesOrder.findMany({
      where: distScope ? { distributorId: distScope } : undefined,
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        distributor: { select: { code: true, businessName: true } },
        items: { include: { productVariant: { select: { sku: true, name: true } } } },
      },
    });

    return ok(orders);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "orders:create");
    const distScope = getDistributorScope(auth);

    const body = await req.json();
    const input = CreateOrderSchema.parse(body);
    const distributorId = distScope ?? input.distributorId;

    if (!distributorId) {
      throw new AppError("VALIDATION_ERROR", "distributorId is required", 422);
    }

    const order = await placeSalesOrder(input, distributorId, auth.userId);
    return ok(order, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
