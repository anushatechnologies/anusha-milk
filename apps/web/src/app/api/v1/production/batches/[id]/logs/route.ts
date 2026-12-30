import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";

const ProcessLogSchema = z.object({
  stageName: z.string().min(2),
  temperatureC: z.number().min(-10).max(150).optional(),
  phValue: z.number().min(0).max(14).optional(),
  notes: z.string().optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "production:write");

    const { id } = await context.params;
    const body = await req.json();
    const input = ProcessLogSchema.parse(body);

    const log = await prisma.processLog.create({
      data: {
        batchId: id,
        stageName: input.stageName,
        temperatureC: input.temperatureC ?? null,
        phValue: input.phValue ?? null,
        notes: input.notes ?? null,
      },
    });

    return ok(log, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
