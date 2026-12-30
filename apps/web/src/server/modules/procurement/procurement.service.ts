import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";
import {
  CollectionShiftSchema,
  MilkTypeSchema,
  ProcurementSourceSchema,
} from "@dairyflow/shared";

export const CreateCollectionSchema = z.object({
  clientRequestId: z.string().uuid().optional(),
  collectionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  shift: CollectionShiftSchema,
  sourceType: ProcurementSourceSchema,
  farmerId: z.string().uuid().optional(),
  collectionCenterId: z.string().uuid().optional(),
  milkType: MilkTypeSchema,
  quantityLiters: z.number().positive(),
  fatPercent: z.number().min(0).max(15),
  snfPercent: z.number().min(0).max(15),
  temperatureC: z.number().min(-5).max(50).optional(),
  analyzerDeviceId: z.string().optional(),
});

export const ApproveCollectionSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED", "HOLD"]),
  rejectionReason: z.string().optional(),
  tankId: z.string().uuid().optional(),
});

export function calculateMilkRate(
  milkType: "COW" | "BUFFALO" | "MIXED",
  fatPercent: number,
  snfPercent: number
): number {
  const base = milkType === "BUFFALO" ? 32 : milkType === "COW" ? 24 : 27;
  const fatBonus = fatPercent * (milkType === "BUFFALO" ? 3.2 : 2.6);
  const snfBonus = Math.max(0, snfPercent - 7.5) * 1.4;
  return Number((base + fatBonus + snfBonus).toFixed(2));
}

export function validateCenterDoubleCountingRule(params: {
  sourceType: "DIRECT_FARMER" | "FARMER_VIA_CENTER" | "CENTER_AGGREGATE";
  existingAggregateCount: number;
  existingFarmerViaCenterCount: number;
}): void {
  if (params.sourceType === "CENTER_AGGREGATE" && params.existingFarmerViaCenterCount > 0) {
    throw new AppError(
      "DOUBLE_COUNTING_CONFLICT",
      "Farmer-level collections already exist for this center, date, and shift. Cannot record an overlapping center aggregate.",
      409
    );
  }
  if (params.sourceType === "FARMER_VIA_CENTER" && params.existingAggregateCount > 0) {
    throw new AppError(
      "DOUBLE_COUNTING_CONFLICT",
      "A center aggregate collection already exists for this center, date, and shift. Cannot record overlapping farmer-level entries.",
      409
    );
  }
}

export async function recordMilkCollection(
  input: z.infer<typeof CreateCollectionSchema>,
  actorUserId: string
) {
  // 1. Offline sync idempotency
  if (input.clientRequestId) {
    const existing = await prisma.milkCollection.findUnique({
      where: { clientRequestId: input.clientRequestId },
    });
    if (existing) {
      return { collection: existing, deduplicated: true };
    }
  }

  if (input.sourceType !== "CENTER_AGGREGATE" && !input.farmerId) {
    throw new AppError("VALIDATION_ERROR", "farmerId is required for farmer collections", 422);
  }
  if (input.sourceType !== "DIRECT_FARMER" && !input.collectionCenterId) {
    throw new AppError(
      "VALIDATION_ERROR",
      "collectionCenterId is required for center collections",
      422
    );
  }

  const colDate = new Date(`${input.collectionDate}T00:00:00.000Z`);

  // 2. Anti-double-counting check for collection centers
  if (input.collectionCenterId && input.sourceType !== "DIRECT_FARMER") {
    const [aggCount, farmerCount] = await Promise.all([
      prisma.milkCollection.count({
        where: {
          collectionCenterId: input.collectionCenterId,
          collectionDate: colDate,
          shift: input.shift,
          sourceType: "CENTER_AGGREGATE",
        },
      }),
      prisma.milkCollection.count({
        where: {
          collectionCenterId: input.collectionCenterId,
          collectionDate: colDate,
          shift: input.shift,
          sourceType: "FARMER_VIA_CENTER",
        },
      }),
    ]);

    validateCenterDoubleCountingRule({
      sourceType: input.sourceType,
      existingAggregateCount: aggCount,
      existingFarmerViaCenterCount: farmerCount,
    });
  }

  // 3. Rate lookup (rate chart first, formula fallback)
  const chart = await prisma.milkRateChart.findFirst({
    where: {
      milkType: input.milkType,
      isActive: true,
      minFat: { lte: input.fatPercent },
      maxFat: { gte: input.fatPercent },
      minSnf: { lte: input.snfPercent },
      maxSnf: { gte: input.snfPercent },
    },
    orderBy: { effectiveFrom: "desc" },
  });

  const ratePerLiter = chart
    ? Number(chart.ratePerLiter)
    : calculateMilkRate(input.milkType, input.fatPercent, input.snfPercent);

  const totalAmount = Number((input.quantityLiters * ratePerLiter).toFixed(2));
  const receiptNumber = `REC-${Date.now().toString().slice(-8)}-${Math.floor(100 + Math.random() * 900)}`;

  const collection = await prisma.milkCollection.create({
    data: {
      receiptNumber,
      clientRequestId: input.clientRequestId ?? null,
      collectionDate: colDate,
      shift: input.shift,
      sourceType: input.sourceType,
      farmerId: input.farmerId ?? null,
      collectionCenterId: input.collectionCenterId ?? null,
      milkType: input.milkType,
      quantityLiters: input.quantityLiters,
      fatPercent: input.fatPercent,
      snfPercent: input.snfPercent,
      temperatureC: input.temperatureC ?? null,
      ratePerLiter,
      totalAmount,
      analyzerDeviceId: input.analyzerDeviceId ?? null,
    },
    include: {
      farmer: { select: { id: true, farmerCode: true, fullName: true } },
      collectionCenter: { select: { id: true, code: true, name: true } },
    },
  });

  await recordAuditLog({
    userId: actorUserId,
    action: "MILK_COLLECTION_RECORDED",
    entityType: "MilkCollection",
    entityId: collection.id,
    metadata: { receiptNumber, quantityLiters: input.quantityLiters, sourceType: input.sourceType },
  });

  return { collection, deduplicated: false };
}

export async function approveOrRejectCollection(
  collectionId: string,
  input: z.infer<typeof ApproveCollectionSchema>,
  actorUserId: string
) {
  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.milkCollection.findUnique({ where: { id: collectionId } });
    if (!existing) {
      throw new AppError("NOT_FOUND", "Milk collection record not found", 404);
    }
    if (existing.approvalStatus !== "PENDING" && existing.approvalStatus !== "HOLD") {
      throw new AppError(
        "INVALID_STATE",
        `Collection is already ${existing.approvalStatus}`,
        409
      );
    }

    if ((input.status === "REJECTED" || input.status === "HOLD") && !input.rejectionReason) {
      throw new AppError("VALIDATION_ERROR", "Reason is required for rejection or hold", 422);
    }

    const updated = await tx.milkCollection.update({
      where: { id: collectionId },
      data: {
        approvalStatus: input.status,
        rejectionReason: input.rejectionReason ?? null,
        approvedById: actorUserId,
        approvedAt: new Date(),
      },
    });

    if (input.status === "APPROVED" && input.tankId) {
      const tank = await tx.milkTank.findUnique({ where: { id: input.tankId } });
      if (!tank) {
        throw new AppError("NOT_FOUND", "Target milk tank not found", 404);
      }
      const nextVol = Number(tank.currentVolumeLiters) + Number(existing.quantityLiters);
      if (nextVol > Number(tank.capacityLiters)) {
        throw new AppError(
          "TANK_CAPACITY_EXCEEDED",
          `Tank ${tank.tankCode} capacity (${tank.capacityLiters} L) exceeded.`,
          409
        );
      }

      await tx.milkTank.update({
        where: { id: tank.id, version: tank.version },
        data: {
          currentVolumeLiters: nextVol,
          version: { increment: 1 },
        },
      });

      await tx.milkLotAllocation.create({
        data: {
          milkCollectionId: existing.id,
          tankId: tank.id,
          quantityLiters: existing.quantityLiters,
        },
      });
    }

    return updated;
  });

  await recordAuditLog({
    userId: actorUserId,
    action: `MILK_COLLECTION_${input.status}`,
    entityType: "MilkCollection",
    entityId: collectionId,
    metadata: { tankId: input.tankId ?? null, reason: input.rejectionReason ?? null },
  });

  return result;
}
