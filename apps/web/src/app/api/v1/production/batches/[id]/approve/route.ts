import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";
import {
  ApproveBatchSchema,
  approveProductionBatch,
} from "@/server/modules/production/production.service";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "production:approve");

    const { id } = await context.params;
    const body = await req.json();
    const input = ApproveBatchSchema.parse(body);

    const result = await approveProductionBatch(id, input, auth.userId);
    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}
