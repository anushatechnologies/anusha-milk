import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "ai:plan");

    const plans = await prisma.aIProductionPlan.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { approvedBy: { select: { fullName: true } } },
    });
    return ok(plans);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "ai:plan");

    const tankSum = await prisma.milkTank.aggregate({
      _sum: { currentVolumeLiters: true },
    });
    const availableMilkL = Number(tankSum._sum.currentVolumeLiters ?? 1000);

    const recommendations = {
      Milk: Math.round(availableMilkL * 0.55),
      Curd: Math.round(availableMilkL * 0.25),
      Paneer: Math.round((availableMilkL * 0.2) / 5),
    };

    const plan = await prisma.aIProductionPlan.create({
      data: {
        planDate: new Date(),
        recommendations,
        rationale: `AI recommended allocation from ${availableMilkL.toFixed(1)} L available tank milk. Pending human approval.`,
        status: "DRAFT",
      },
    });

    return ok(plan, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
