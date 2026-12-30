import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";

const CreateVariantSchema = z.object({
  productId: z.string().uuid(),
  sku: z.string().min(3),
  name: z.string().min(2),
  packSize: z.number().positive(),
  unit: z.enum(["ML", "L", "G", "KG"]),
  mrp: z.number().positive(),
  basePrice: z.number().positive(),
  gstPercent: z.number().min(0).max(28).default(0),
});

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "production:read");

    const products = await prisma.product.findMany({
      where: { deletedAt: null },
      orderBy: { code: "asc" },
      include: {
        variants: { where: { deletedAt: null }, orderBy: { sku: "asc" } },
      },
    });

    return ok(products);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "production:write");

    const body = await req.json();
    const input = CreateVariantSchema.parse(body);

    const variant = await prisma.productVariant.create({
      data: input,
      include: { product: { select: { name: true, category: true } } },
    });

    return ok(variant, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
