import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";
import { approveSalesOrder } from "@/server/modules/sales/sales.service";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "orders:approve");

    const { id } = await context.params;
    const result = await approveSalesOrder(id, auth.userId);
    return ok(result);
  } catch (err) {
    return handleApiError(err);
  }
}
