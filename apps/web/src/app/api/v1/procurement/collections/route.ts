import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";
import {
  CreateCollectionSchema,
  recordMilkCollection,
} from "@/server/modules/procurement/procurement.service";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "procurement:read");

    const collections = await prisma.milkCollection.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        farmer: { select: { id: true, farmerCode: true, fullName: true } },
        collectionCenter: { select: { id: true, code: true, name: true } },
      },
    });

    return ok(collections);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "procurement:create");

    const body = await req.json();
    const input = CreateCollectionSchema.parse(body);
    const result = await recordMilkCollection(input, auth.userId);

    return ok(result.collection, { deduplicated: result.deduplicated }, result.deduplicated ? 200 : 201);
  } catch (err) {
    return handleApiError(err);
  }
}
