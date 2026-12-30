import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";
import {
  CreateQualityCheckSchema,
  createQualityCheck,
} from "@/server/modules/quality/quality.service";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "quality:read");

    const checks = await prisma.qualityCheck.findMany({
      orderBy: { checkedAt: "desc" },
      take: 100,
      include: {
        results: { include: { parameter: true } },
      },
    });

    return ok(checks);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "quality:create");

    const body = await req.json();
    const input = CreateQualityCheckSchema.parse(body);
    const check = await createQualityCheck(input, auth.userId);

    return ok(check, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
