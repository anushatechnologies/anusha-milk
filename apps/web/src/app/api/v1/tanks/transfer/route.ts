import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";
import { TankTransferSchema, transferBetweenTanks } from "@/server/modules/tanks/tanks.service";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "tanks:write");

    const body = await req.json();
    const input = TankTransferSchema.parse(body);
    const movement = await transferBetweenTanks(input, auth.userId);
    return ok(movement, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
