import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";
import {
  CompleteBatchSchema,
  completeProductionBatch,
} from "@/server/modules/production/production.service";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "production:write");

    const { id } = await context.params;
    const body = await req.json();
    const input = CompleteBatchSchema.parse(body);

    const updated = await completeProductionBatch(id, input, auth.userId);
    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
