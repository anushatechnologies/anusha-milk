import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { getDistributorScope, requireAuth, requirePermission } from "@/lib/auth/rbac";
import {
  RecordDistributorPaymentSchema,
  recordDistributorPayment,
} from "@/server/modules/finance/finance.service";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    const distScope = getDistributorScope(auth);
    if (!distScope) {
      requirePermission(auth, "finance:read");
    }

    const payments = await prisma.payment.findMany({
      where: distScope ? { distributorId: distScope } : undefined,
      orderBy: { paidAt: "desc" },
      take: 100,
      include: {
        distributor: { select: { code: true, businessName: true } },
        allocations: { include: { invoice: { select: { invoiceNumber: true } } } },
      },
    });

    return ok(payments);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "finance:post_payment");

    const body = await req.json();
    const input = RecordDistributorPaymentSchema.parse(body);
    const payment = await recordDistributorPayment(input, auth.userId);
    return ok(payment, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
