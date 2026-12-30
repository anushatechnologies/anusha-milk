import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";

const CreateDispatchSchema = z.object({
  vehicleId: z.string().uuid(),
  driverId: z.string().uuid().optional(),
  dispatchDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "dispatch:read");

    const dispatches = await prisma.dispatch.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        vehicle: { select: { vehicleNumber: true, vehicleType: true } },
        driver: { select: { employeeCode: true, user: { select: { fullName: true } } } },
        deliveryConfirmation: true,
        _count: { select: { items: true } },
      },
    });

    return ok(dispatches);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "dispatch:write");

    const body = await req.json();
    const input = CreateDispatchSchema.parse(body);

    const dispatchNumber = `DSP-${Date.now().toString().slice(-7)}`;
    const dispatch = await prisma.dispatch.create({
      data: {
        dispatchNumber,
        vehicleId: input.vehicleId,
        driverId: input.driverId ?? null,
        dispatchDate: new Date(`${input.dispatchDate}T00:00:00.000Z`),
      },
      include: { vehicle: true },
    });

    return ok(dispatch, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
