import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";

const CreatePackagingLogSchema = z.object({
  batchId: z.string().uuid(),
  productVariantId: z.string().uuid(),
  goodUnits: z.number().int().positive(),
  damagedUnits: z.number().int().min(0).default(0),
  mfgDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  expiryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "packaging:read");

    const logs = await prisma.packagingLog.findMany({
      orderBy: { loggedAt: "desc" },
      take: 100,
      include: {
        batch: { select: { batchNumber: true } },
        productVariant: { select: { sku: true, name: true } },
      },
    });

    return ok(logs);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "packaging:write");

    const body = await req.json();
    const input = CreatePackagingLogSchema.parse(body);

    const log = await prisma.packagingLog.create({
      data: {
        batchId: input.batchId,
        productVariantId: input.productVariantId,
        goodUnits: input.goodUnits,
        damagedUnits: input.damagedUnits,
        mfgDate: new Date(`${input.mfgDate}T00:00:00.000Z`),
        expiryDate: new Date(`${input.expiryDate}T00:00:00.000Z`),
      },
      include: {
        batch: { select: { batchNumber: true } },
        productVariant: { select: { sku: true, name: true } },
      },
    });

    return ok(log, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
