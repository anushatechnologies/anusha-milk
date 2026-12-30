import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/lib/audit";

export const CreateQualityCheckSchema = z.object({
  clientRequestId: z.string().uuid().optional(),
  referenceType: z.enum(["RAW_MILK", "PRODUCTION_BATCH", "TANK"]),
  referenceId: z.string().uuid(),
  overallStatus: z.enum(["PENDING", "APPROVED", "REJECTED", "HOLD"]).default("PENDING"),
  notes: z.string().optional(),
  readings: z
    .array(
      z.object({
        parameterCode: z.string(),
        parameterName: z.string(),
        unit: z.string(),
        measuredValue: z.string(),
        isPass: z.boolean(),
      })
    )
    .min(1),
});

export async function createQualityCheck(
  input: z.infer<typeof CreateQualityCheckSchema>,
  actorUserId: string
) {
  if (input.clientRequestId) {
    const existing = await prisma.qualityCheck.findUnique({
      where: { clientRequestId: input.clientRequestId },
      include: { results: { include: { parameter: true } } },
    });
    if (existing) return existing;
  }

  const check = await prisma.$transaction(async (tx) => {
    const created = await tx.qualityCheck.create({
      data: {
        clientRequestId: input.clientRequestId ?? null,
        referenceType: input.referenceType,
        referenceId: input.referenceId,
        overallStatus: input.overallStatus,
        notes: input.notes ?? null,
      },
    });

    for (const r of input.readings) {
      const param = await tx.qualityParameter.upsert({
        where: { code: r.parameterCode },
        update: {},
        create: {
          code: r.parameterCode,
          name: r.parameterName,
          unit: r.unit,
        },
      });

      await tx.qualityResult.create({
        data: {
          qualityCheckId: created.id,
          parameterId: param.id,
          measuredValue: r.measuredValue,
          isPass: r.isPass,
        },
      });
    }

    return tx.qualityCheck.findUniqueOrThrow({
      where: { id: created.id },
      include: { results: { include: { parameter: true } } },
    });
  });

  await recordAuditLog({
    userId: actorUserId,
    action: "QUALITY_CHECK_CREATED",
    entityType: "QualityCheck",
    entityId: check.id,
    metadata: { referenceType: input.referenceType, overallStatus: input.overallStatus },
  });

  return check;
}
