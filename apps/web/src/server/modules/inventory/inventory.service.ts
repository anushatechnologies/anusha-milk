import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";

export const StockAdjustmentSchema = z.object({
  lotId: z.string().uuid(),
  deltaQty: z.number().refine((v) => v !== 0, "deltaQty must be non-zero"),
  reason: z.string().min(3),
});

export interface FefoLotCandidate {
  id: string;
  lotNumber: string;
  quantityAvailable: number;
  expiryDate: Date | null;
}

/**
 * Pure FEFO lot allocation planner: sorts earliest-expiring non-expired lots first
 * and computes exact deductions across lots.
 */
export function planFefoDeductions(
  lots: FefoLotCandidate[],
  requestedQty: number,
  now: Date = new Date()
): Array<{ lotId: string; lotNumber: string; deductQty: number }> {
  if (requestedQty <= 0) {
    throw new AppError("VALIDATION_ERROR", "Requested quantity must be positive", 422);
  }

  const eligible = lots
    .filter((l) => l.quantityAvailable > 0 && (!l.expiryDate || l.expiryDate >= now))
    .sort((a, b) => {
      if (!a.expiryDate && !b.expiryDate) return 0;
      if (!a.expiryDate) return 1;
      if (!b.expiryDate) return -1;
      return a.expiryDate.getTime() - b.expiryDate.getTime();
    });

  let remaining = requestedQty;
  const plan: Array<{ lotId: string; lotNumber: string; deductQty: number }> = [];

  for (const lot of eligible) {
    if (remaining <= 0) break;
    const take = Math.min(lot.quantityAvailable, remaining);
    plan.push({ lotId: lot.id, lotNumber: lot.lotNumber, deductQty: take });
    remaining = Number((remaining - take).toFixed(3));
  }

  if (remaining > 0) {
    throw new AppError(
      "INSUFFICIENT_STOCK",
      `Insufficient non-expired FEFO stock. Short by ${remaining} units.`,
      409
    );
  }

  return plan;
}

/**
 * Reserves FEFO inventory lots inside an active Prisma transaction.
 */
export async function reserveInventoryFefo(
  tx: Prisma.TransactionClient,
  productVariantId: string,
  requestedQty: number,
  referenceId: string
) {
  const lots = await tx.inventoryLot.findMany({
    where: { productVariantId, quantityAvailable: { gt: 0 } },
    orderBy: [{ expiryDate: "asc" }, { createdAt: "asc" }],
  });

  const plan = planFefoDeductions(
    lots.map((l) => ({
      id: l.id,
      lotNumber: l.lotNumber,
      quantityAvailable: Number(l.quantityAvailable),
      expiryDate: l.expiryDate,
    })),
    requestedQty
  );

  for (const step of plan) {
    const lot = lots.find((l) => l.id === step.lotId)!;
    await tx.inventoryLot.update({
      where: { id: lot.id, version: lot.version },
      data: {
        quantityAvailable: Number(lot.quantityAvailable) - step.deductQty,
        quantityReserved: Number(lot.quantityReserved) + step.deductQty,
        version: { increment: 1 },
      },
    });

    await tx.stockTransaction.create({
      data: {
        lotId: lot.id,
        transactionType: "ALLOCATION",
        quantity: step.deductQty,
        referenceType: "SalesOrder",
        referenceId,
        notes: `FEFO reserved ${step.deductQty} from ${lot.lotNumber}`,
      },
    });
  }

  return plan;
}

export async function adjustInventoryLot(
  input: z.infer<typeof StockAdjustmentSchema>,
  actorUserId: string,
  actorName: string
) {
  const result = await prisma.$transaction(async (tx) => {
    const lot = await tx.inventoryLot.findUnique({ where: { id: input.lotId } });
    if (!lot) throw new AppError("NOT_FOUND", "Inventory lot not found", 404);

    const nextQty = Number(lot.quantityAvailable) + input.deltaQty;
    if (nextQty < 0) {
      throw new AppError("INSUFFICIENT_STOCK", "Adjustment would result in negative stock", 409);
    }

    const updatedLot = await tx.inventoryLot.update({
      where: { id: lot.id, version: lot.version },
      data: {
        quantityAvailable: nextQty,
        version: { increment: 1 },
      },
    });

    const adj = await tx.stockAdjustment.create({
      data: {
        lotId: lot.id,
        deltaQty: input.deltaQty,
        reason: input.reason,
        adjustedBy: actorName,
      },
    });

    await tx.stockTransaction.create({
      data: {
        lotId: lot.id,
        transactionType: input.deltaQty > 0 ? "ADJUSTMENT_IN" : "ADJUSTMENT_OUT",
        quantity: Math.abs(input.deltaQty),
        referenceType: "StockAdjustment",
        referenceId: adj.id,
        notes: input.reason,
      },
    });

    return updatedLot;
  });

  await recordAuditLog({
    userId: actorUserId,
    action: "INVENTORY_ADJUSTMENT",
    entityType: "InventoryLot",
    entityId: input.lotId,
    metadata: input,
  });

  return result;
}
