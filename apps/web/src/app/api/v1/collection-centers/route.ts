import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";

const CreateCenterSchema = z.object({
  name: z.string().min(2),
  village: z.string().min(2),
  address: z.string().min(3),
  phone: z.string().min(8).max(15),
  managerUserId: z.string().uuid().optional().nullable(),
});

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "centers:read");

    const centers = await prisma.collectionCenter.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
      include: {
        manager: { select: { id: true, fullName: true, phone: true } },
        _count: { select: { farmers: true, collections: true } },
      },
    });

    return ok(centers);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "centers:write");

    const body = await req.json();
    const input = CreateCenterSchema.parse(body);

    const count = await prisma.collectionCenter.count();
    const code = `CC-${String(count + 1).padStart(3, "0")}`;

    const center = await prisma.collectionCenter.create({
      data: {
        code,
        name: input.name,
        village: input.village,
        address: input.address,
        phone: input.phone,
        managerUserId: input.managerUserId ?? null,
      },
    });

    return ok(center, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
