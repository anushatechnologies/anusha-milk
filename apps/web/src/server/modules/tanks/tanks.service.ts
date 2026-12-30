import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";

export const TankTransferSchema = z.object({
  sourceTankId: z.string().uuid(),
  targetTankId: z.string().uuid(),
  quantityLiters: z.number().positive(),
  reason: z.string().optional(),
});

export const TankTempSchema = z.object({
  temperatureC: z.number().min(-5).max(50),
  source: z.enum(["SENSOR", "MANUAL"]).default("MANUAL"),
});

export const TankCleaningSchema = z.object({
  cipType: z.string().min(2),
  notes: z.string().optional(),
});

export async function transferBetweenTanks(
  input: z.infer<typeof TankTransferSchema>,
  actorUserId: string
) {
  if (input.sourceTankId === input.targetTankId) {
    throw new AppError("VALIDATION_ERROR", "Source and target tanks must differ", 422);
  }

  const movement = await prisma.$transaction(async (tx) => {
    const [src, tgt] = await Promise.all([
      tx.milkTank.findUnique({ where: { id: input.sourceTankId } }),
      tx.milkTank.findUnique({ where: { id: input.targetTankId } }),
    ]);

    if (!src || !tgt) {
      throw new AppError("NOT_FOUND", "Source or target tank not found", 404);
    }

    if (Number(src.currentVolumeLiters) < input.quantityLiters) {
      throw new AppError("INSUFFICIENT_TANK_VOLUME", "Source tank does not have enough milk", 409);
    }

    const nextTargetVol = Number(tgt.currentVolumeLiters) + input.quantityLiters;
    if (nextTargetVol > Number(tgt.capacityLiters)) {
      throw new AppError("TANK_CAPACITY_EXCEEDED", "Target tank capacity exceeded", 409);
    }

    await tx.milkTank.update({
      where: { id: src.id, version: src.version },
      data: {
        currentVolumeLiters: Number(src.currentVolumeLiters) - input.quantityLiters,
        version: { increment: 1 },
      },
    });

    await tx.milkTank.update({
      where: { id: tgt.id, version: tgt.version },
      data: {
        currentVolumeLiters: nextTargetVol,
        version: { increment: 1 },
      },
    });

    return tx.tankMovement.create({
      data: {
        sourceTankId: src.id,
        targetTankId: tgt.id,
        quantityLiters: input.quantityLiters,
        reason: input.reason ?? "Plant transfer",
      },
    });
  });

  await recordAuditLog({
    userId: actorUserId,
    action: "TANK_TRANSFER",
    entityType: "TankMovement",
    entityId: movement.id,
    metadata: input,
  });

  return movement;
}

export async function logTankTemperature(
  tankId: string,
  input: z.infer<typeof TankTempSchema>
) {
  const isAlert = input.temperatureC > 6.0;
  const [log] = await prisma.$transaction([
    prisma.tankTemperatureLog.create({
      data: {
        tankId,
        temperatureC: input.temperatureC,
        isAlert,
        source: input.source,
      },
    }),
    prisma.milkTank.update({
      where: { id: tankId },
      data: { currentTempC: input.temperatureC },
    }),
  ]);
  return log;
}

export async function logTankCleaning(
  tankId: string,
  input: z.infer<typeof TankCleaningSchema>,
  actorName: string
) {
  const [log] = await prisma.$transaction([
    prisma.tankCleaningLog.create({
      data: {
        tankId,
        cipType: input.cipType,
        cleanedBy: actorName,
        notes: input.notes ?? null,
      },
    }),
    prisma.milkTank.update({
      where: { id: tankId },
      data: { lastCleanedAt: new Date() },
    }),
  ]);
  return log;
}
