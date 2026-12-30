import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";

const CreateVehicleSchema = z.object({
  vehicleNumber: z.string().min(4),
  vehicleType: z.string().min(2),
  capacityKg: z.number().positive(),
  isRefrigerated: z.boolean().default(true),
});

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "dispatch:read");

    const vehicles = await prisma.vehicle.findMany({ orderBy: { vehicleNumber: "asc" } });
    return ok(vehicles);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "dispatch:write");

    const body = await req.json();
    const input = CreateVehicleSchema.parse(body);

    const vehicle = await prisma.vehicle.create({ data: input });
    return ok(vehicle, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
