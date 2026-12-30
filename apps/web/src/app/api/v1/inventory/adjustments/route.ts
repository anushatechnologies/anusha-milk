import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";
import {
  StockAdjustmentSchema,
  adjustInventoryLot,
} from "@/server/modules/inventory/inventory.service";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "inventory:adjust");

    const body = await req.json();
    const input = StockAdjustmentSchema.parse(body);

    const updated = await adjustInventoryLot(input, auth.userId, auth.fullName);
    return ok(updated, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
