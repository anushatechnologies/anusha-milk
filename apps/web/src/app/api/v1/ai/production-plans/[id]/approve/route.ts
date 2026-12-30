import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { AppError, handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";
import { recordAuditLog } from "@/lib/audit";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "production:approve");

    const { id } = await context.params;
    const plan = await prisma.aIProductionPlan.findUnique({ where: { id } });
    if (!plan) throw new AppError("NOT_FOUND", "AI Production Plan not found", 404);
    if (plan.status !== "DRAFT") {
      throw new AppError("INVALID_STATE", `Plan is already ${plan.status}`, 409);
    }

    const updated = await prisma.aIProductionPlan.update({
      where: { id },
      data: {
        status: "APPROVED",
        approvedById: auth.userId,
        approvedAt: new Date(),
      },
    });

    await recordAuditLog({
      userId: auth.userId,
      action: "AI_PRODUCTION_PLAN_APPROVED",
      entityType: "AIProductionPlan",
      entityId: id,
    });

    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
