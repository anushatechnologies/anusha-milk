import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";
import {
  CreateBatchSchema,
  createProductionBatch,
} from "@/server/modules/production/production.service";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "production:read");

    const batches = await prisma.productionBatch.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        recipe: { include: { product: { select: { id: true, name: true } } } },
        outputs: { include: { productVariant: { select: { sku: true, name: true } } } },
      },
    });

    return ok(batches);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "production:create");

    const body = await req.json();
    const input = CreateBatchSchema.parse(body);
    const batch = await createProductionBatch(input, auth.userId);
    return ok(batch, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
