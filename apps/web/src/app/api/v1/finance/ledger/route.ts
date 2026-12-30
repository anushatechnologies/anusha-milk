import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "finance:read");

    const [entries, revenueSum, expenseSum, farmerPayoutSum] = await Promise.all([
      prisma.financialLedger.findMany({ orderBy: { entryDate: "desc" }, take: 100 }),
      prisma.invoice.aggregate({ _sum: { totalAmount: true } }),
      prisma.expense.aggregate({ _sum: { amount: true } }),
      prisma.farmerPayment.aggregate({ _sum: { netPayable: true } }),
    ]);

    const totalRevenue = Number(revenueSum._sum.totalAmount ?? 0);
    const totalExpenses = Number(expenseSum._sum.amount ?? 0);
    const totalProcurementCost = Number(farmerPayoutSum._sum.netPayable ?? 0);

    return ok({
      entries,
      pnl: {
        totalRevenue,
        totalProcurementCost,
        totalExpenses,
        netProfit: Number((totalRevenue - totalProcurementCost - totalExpenses).toFixed(2)),
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
