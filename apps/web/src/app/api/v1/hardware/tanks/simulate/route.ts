import { NextRequest } from "next/server";
import { z } from "zod";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";
import { simulateTankTemperatureReadings } from "@/server/modules/hardware/iot-tank.service";

const SimulateSchema = z.object({
  tankId: z.string().uuid().optional(),
  simulateAlertSpike: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "tanks:write");

    const body = await req.json().catch(() => ({}));
    const input = SimulateSchema.parse(body);

    const readings = await simulateTankTemperatureReadings({
      tankId: input.tankId,
      simulateAlertSpike: input.simulateAlertSpike,
      actorUserId: auth.userId,
    });

    return ok(readings, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
