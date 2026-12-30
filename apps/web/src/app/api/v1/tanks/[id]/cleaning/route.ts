import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";
import { TankCleaningSchema, logTankCleaning } from "@/server/modules/tanks/tanks.service";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "tanks:write");

    const { id } = await context.params;
    const body = await req.json();
    const input = TankCleaningSchema.parse(body);

    const log = await logTankCleaning(id, input, auth.fullName);
    return ok(log, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
