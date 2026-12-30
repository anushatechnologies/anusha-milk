import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";
import {
  ApproveCollectionSchema,
  approveOrRejectCollection,
} from "@/server/modules/procurement/procurement.service";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "quality:approve");

    const { id } = await context.params;
    const body = await req.json();
    const input = ApproveCollectionSchema.parse(body);

    const updated = await approveOrRejectCollection(id, input, auth.userId);
    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
