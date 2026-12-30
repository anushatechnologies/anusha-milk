import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";

export const CreateBatchSchema = z.object({
  recipeId: z.string().uuid(),
  productionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  plannedMilkL: z.number().positive(),
  tankId: z.string().uuid().optional(),
});

export const CompleteBatchSchema = z.object({
  actualMilkL: z.number().positive(),
  actualYieldKg: z.number().nonnegative(),
  wastageKg: z.number().nonnegative().default(0),
});

export const ApproveBatchSchema = z.object({
  productVariantId: z.string().uuid(),
  unitsProduced: z.number().int().positive(),
  locationId: z.string().uuid().optional(),
  notes: z.string().optional(),
});

export function computeYieldPercentage(
  expectedYieldKg: number,
  actualYieldKg: number
): number {
  if (expectedYieldKg <= 0) return 0;
  return Number(((actualYieldKg / expectedYieldKg) * 100).toFixed(2));
}

export async function createProductionBatch(
  input: z.infer<typeof CreateBatchSchema>,
  actorUserId: string
) {
  const batch = await prisma.$transaction(async (tx) => {
    const recipe = await tx.recipe.findUnique({
      where: { id: input.recipeId },
      include: { product: true },
    });
    if (!recipe) throw new AppError("NOT_FOUND", "Recipe not found", 404);

    const expectedYieldKg = Number(
      ((input.plannedMilkL * Number(recipe.expectedYieldPct)) / 100).toFixed(3)
    );
    const batchNumber = `BCH-${Date.now().toString().slice(-7)}-${Math.floor(10 + Math.random() * 90)}`;

    if (input.tankId) {
      const tank = await tx.milkTank.findUnique({ where: { id: input.tankId } });
      if (!tank) throw new AppError("NOT_FOUND", "Milk tank not found", 404);
      if (Number(tank.currentVolumeLiters) < input.plannedMilkL) {
        throw new AppError(
          "INSUFFICIENT_TANK_VOLUME",
          `Tank ${tank.tankCode} has only ${tank.currentVolumeLiters} L available`,
          409
        );
      }

      await tx.milkTank.update({
        where: { id: tank.id, version: tank.version },
        data: {
          currentVolumeLiters: Number(tank.currentVolumeLiters) - input.plannedMilkL,
          version: { increment: 1 },
        },
      });
    }

    const created = await tx.productionBatch.create({
      data: {
        batchNumber,
        recipeId: recipe.id,
        productionDate: new Date(`${input.productionDate}T00:00:00.000Z`),
        plannedMilkL: input.plannedMilkL,
        expectedYieldKg,
        status: "IN_PROGRESS",
        startedAt: new Date(),
      },
    });

    await tx.batchInput.create({
      data: {
        batchId: created.id,
        tankId: input.tankId ?? null,
        materialName: `Raw Milk (${recipe.product.name})`,
        quantityUsed: input.plannedMilkL,
        unit: "L",
      },
    });

    return created;
  });

  await recordAuditLog({
    userId: actorUserId,
    action: "PRODUCTION_BATCH_CREATED",
    entityType: "ProductionBatch",
    entityId: batch.id,
    metadata: { batchNumber: batch.batchNumber, plannedMilkL: input.plannedMilkL },
  });

  return batch;
}

export async function completeProductionBatch(
  batchId: string,
  input: z.infer<typeof CompleteBatchSchema>,
  actorUserId: string
) {
  const existing = await prisma.productionBatch.findUnique({ where: { id: batchId } });
  if (!existing) throw new AppError("NOT_FOUND", "Production batch not found", 404);
  if (existing.status !== "IN_PROGRESS" && existing.status !== "PLANNED") {
    throw new AppError("INVALID_STATE", `Batch is already ${existing.status}`, 409);
  }

  const updated = await prisma.productionBatch.update({
    where: { id: batchId },
    data: {
      actualMilkL: input.actualMilkL,
      actualYieldKg: input.actualYieldKg,
      wastageKg: input.wastageKg,
      status: "QC_PENDING",
      completedAt: new Date(),
    },
  });

  await recordAuditLog({
    userId: actorUserId,
    action: "PRODUCTION_BATCH_COMPLETED",
    entityType: "ProductionBatch",
    entityId: batchId,
    metadata: input,
  });

  return updated;
}

export async function approveProductionBatch(
  batchId: string,
  input: z.infer<typeof ApproveBatchSchema>,
  actorUserId: string
) {
  const result = await prisma.$transaction(async (tx) => {
    const batch = await tx.productionBatch.findUnique({
      where: { id: batchId },
      include: { recipe: { include: { product: true } } },
    });
    if (!batch) throw new AppError("NOT_FOUND", "Production batch not found", 404);
    if (batch.status !== "QC_PENDING") {
      throw new AppError("INVALID_STATE", "Batch must be in QC_PENDING status to approve", 409);
    }

    const variant = await tx.productVariant.findUnique({
      where: { id: input.productVariantId },
      include: { product: true },
    });
    if (!variant) throw new AppError("NOT_FOUND", "Product variant not found", 404);

    const location = input.locationId
      ? await tx.inventoryLocation.findUnique({ where: { id: input.locationId } })
      : await tx.inventoryLocation.findFirst({ orderBy: { createdAt: "asc" } });
    if (!location) throw new AppError("NOT_FOUND", "No inventory location configured", 404);

    const mfgDate = new Date();
    const expiryDate = new Date(mfgDate);
    expiryDate.setDate(expiryDate.getDate() + variant.product.shelfLifeDays);

    await tx.batchQC.upsert({
      where: { batchId },
      update: { status: "APPROVED", notes: input.notes ?? null, inspectedAt: new Date() },
      create: { batchId, status: "APPROVED", notes: input.notes ?? null },
    });

    await tx.batchOutput.create({
      data: {
        batchId,
        productVariantId: variant.id,
        quantityUnits: input.unitsProduced,
        mfgDate,
        expiryDate,
      },
    });

    const lotNumber = `LOT-${variant.sku}-${Date.now().toString().slice(-6)}`;
    const lot = await tx.inventoryLot.create({
      data: {
        lotNumber,
        category: "FINISHED_GOOD",
        productVariantId: variant.id,
        itemName: variant.name,
        locationId: location.id,
        quantityAvailable: input.unitsProduced,
        quantityReserved: 0,
        unitCost: Number(variant.basePrice) * 0.75,
        mfgDate,
        expiryDate,
      },
    });

    await tx.stockTransaction.create({
      data: {
        lotId: lot.id,
        transactionType: "PRODUCTION_OUTPUT",
        quantity: input.unitsProduced,
        referenceType: "ProductionBatch",
        referenceId: batchId,
        notes: `Batch ${batch.batchNumber} released to FEFO inventory`,
      },
    });

    const approvedBatch = await tx.productionBatch.update({
      where: { id: batchId },
      data: {
        status: "APPROVED",
        approvedById: actorUserId,
        approvedAt: new Date(),
      },
    });

    return { batch: approvedBatch, lot };
  });

  await recordAuditLog({
    userId: actorUserId,
    action: "PRODUCTION_BATCH_APPROVED",
    entityType: "ProductionBatch",
    entityId: batchId,
    metadata: { lotNumber: result.lot.lotNumber, unitsProduced: input.unitsProduced },
  });

  return result;
}
