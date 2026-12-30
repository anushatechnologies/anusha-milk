import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";
import { getDashboardSummary } from "@/server/modules/dashboard/dashboard.service";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "dashboard:read");

    const { searchParams } = new URL(req.url);
    const toParam = searchParams.get("to");
    const fromParam = searchParams.get("from");

    const toDate = toParam ? new Date(toParam) : new Date();
    toDate.setHours(23, 59, 59, 999);

    const fromDate = fromParam ? new Date(fromParam) : new Date();
    fromDate.setHours(0, 0, 0, 0);

    const summary = await getDashboardSummary(fromDate, toDate);
    return ok(summary);
  } catch (err) {
    return handleApiError(err);
  }
}
