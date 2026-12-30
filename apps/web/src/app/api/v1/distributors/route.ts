import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";

const CreateDistributorSchema = z.object({
  businessName: z.string().min(2),
  contactName: z.string().min(2),
  phone: z.string().min(8).max(15),
  gstNumber: z.string().optional(),
  address: z.string().min(3),
  creditLimit: z.number().nonnegative().default(100000),
  paymentTermsDays: z.number().int().positive().default(15),
});

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "distributors:read");

    const distributors = await prisma.distributor.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { retailers: true, orders: true } } },
    });

    return ok(distributors);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "distributors:write");

    const body = await req.json();
    const input = CreateDistributorSchema.parse(body);

    const count = await prisma.distributor.count();
    const code = `DIST-${String(count + 1).padStart(3, "0")}`;

    const created = await prisma.distributor.create({
      data: { code, ...input },
    });

    return ok(created, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
