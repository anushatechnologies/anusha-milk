import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";
import { recordAuditLog } from "@/lib/audit";

const CreateFarmerSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().min(8).max(15),
  village: z.string().min(2),
  address: z.string().optional(),
  collectionCenterId: z.string().uuid().optional().nullable(),
  bankName: z.string().optional(),
  bankAccountLast4: z.string().max(4).optional(),
  ifscCode: z.string().optional(),
  upiId: z.string().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "farmers:read");

    const farmers = await prisma.farmer.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
      include: {
        collectionCenter: { select: { id: true, code: true, name: true } },
      },
    });

    return ok(farmers);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "farmers:write");

    const body = await req.json();
    const input = CreateFarmerSchema.parse(body);

    const count = await prisma.farmer.count();
    const farmerCode = `FRM-${String(count + 1).padStart(4, "0")}`;

    const farmer = await prisma.farmer.create({
      data: {
        farmerCode,
        fullName: input.fullName,
        phone: input.phone,
        village: input.village,
        address: input.address ?? null,
        collectionCenterId: input.collectionCenterId ?? null,
        bankName: input.bankName ?? null,
        bankAccountLast4: input.bankAccountLast4 ?? null,
        ifscCode: input.ifscCode ?? null,
        upiId: input.upiId ?? null,
      },
      include: {
        collectionCenter: { select: { id: true, code: true, name: true } },
      },
    });

    await recordAuditLog({
      userId: auth.userId,
      action: "FARMER_REGISTERED",
      entityType: "Farmer",
      entityId: farmer.id,
      metadata: { farmerCode },
    });

    return ok(farmer, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
