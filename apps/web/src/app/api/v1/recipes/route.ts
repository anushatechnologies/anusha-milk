import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";

const CreateRecipeSchema = z.object({
  productId: z.string().uuid(),
  name: z.string().min(2),
  expectedYieldPct: z.number().positive().max(100),
  milkPerUnitLiters: z.number().positive(),
  items: z
    .array(
      z.object({
        ingredientName: z.string().min(2),
        quantityPer100L: z.number().positive(),
        unit: z.string().min(1),
      })
    )
    .default([]),
});

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "production:read");

    const recipes = await prisma.recipe.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      include: {
        product: { select: { id: true, name: true, category: true } },
        items: true,
      },
    });

    return ok(recipes);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "production:write");

    const body = await req.json();
    const input = CreateRecipeSchema.parse(body);

    const recipe = await prisma.recipe.create({
      data: {
        productId: input.productId,
        name: input.name,
        expectedYieldPct: input.expectedYieldPct,
        milkPerUnitLiters: input.milkPerUnitLiters,
        items: { create: input.items },
      },
      include: { product: true, items: true },
    });

    return ok(recipe, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
