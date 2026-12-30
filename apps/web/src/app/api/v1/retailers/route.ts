import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AppError, handleApiError, ok } from "@/lib/api-response";
import { getDistributorScope, requireAuth, requirePermission } from "@/lib/auth/rbac";

const CreateRetailerSchema = z.object({
  distributorId: z.string().uuid().optional(),
  shopName: z.string().min(2),
  ownerName: z.string().min(2),
  phone: z.string().min(8).max(15),
  routeName: z.string().optional(),
  address: z.string().min(3),
});

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "retailers:read");
    const distScope = getDistributorScope(auth);

    const retailers = await prisma.retailer.findMany({
      where: {
        deletedAt: null,
        ...(distScope ? { distributorId: distScope } : {}),
      },
      orderBy: { createdAt: "desc" },
      include: { distributor: { select: { code: true, businessName: true } } },
    });

    return ok(retailers);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "retailers:write");
    const distScope = getDistributorScope(auth);

    const body = await req.json();
    const input = CreateRetailerSchema.parse(body);
    const distributorId = distScope ?? input.distributorId;

    if (!distributorId) {
      throw new AppError("VALIDATION_ERROR", "distributorId is required", 422);
    }

    const retailer = await prisma.retailer.create({
      data: {
        distributorId,
        shopName: input.shopName,
        ownerName: input.ownerName,
        phone: input.phone,
        routeName: input.routeName ?? null,
        address: input.address,
      },
    });

    return ok(retailer, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
