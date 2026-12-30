import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { getDistributorScope, requireAuth, requirePermission } from "@/lib/auth/rbac";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    const distScope = getDistributorScope(auth);
    if (!distScope) {
      requirePermission(auth, "finance:read");
    }

    const invoices = await prisma.invoice.findMany({
      where: distScope ? { distributorId: distScope } : undefined,
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        distributor: { select: { code: true, businessName: true, gstNumber: true } },
        items: true,
      },
    });

    return ok(invoices);
  } catch (err) {
    return handleApiError(err);
  }
}
