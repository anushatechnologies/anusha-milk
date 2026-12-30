import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { AppError, handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ type: string }> }
) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "reports:read");

    const { type } = await context.params;

    switch (type) {
      case "procurement": {
        const rows = await prisma.milkCollection.findMany({
          orderBy: { collectionDate: "desc" },
          take: 200,
          include: {
            farmer: { select: { farmerCode: true, fullName: true } },
            collectionCenter: { select: { code: true, name: true } },
          },
        });
        return ok({ reportType: "procurement", rows });
      }
      case "inventory": {
        const rows = await prisma.inventoryLot.findMany({
          orderBy: { expiryDate: "asc" },
          include: { location: { select: { name: true } } },
        });
        return ok({ reportType: "inventory", rows });
      }
      case "sales": {
        const rows = await prisma.salesOrder.findMany({
          orderBy: { orderDate: "desc" },
          take: 200,
          include: { distributor: { select: { code: true, businessName: true } } },
        });
        return ok({ reportType: "sales", rows });
      }
      case "financial": {
        const [invoices, expenses] = await Promise.all([
          prisma.invoice.aggregate({ _sum: { totalAmount: true, paidAmount: true } }),
          prisma.expense.aggregate({ _sum: { amount: true } }),
        ]);
        return ok({
          reportType: "financial",
          summary: {
            billedRevenue: Number(invoices._sum.totalAmount ?? 0),
            collectedRevenue: Number(invoices._sum.paidAmount ?? 0),
            expenses: Number(expenses._sum.amount ?? 0),
          },
        });
      }
      default:
        throw new AppError("NOT_FOUND", `Unknown report type: ${type}`, 404);
    }
  } catch (err) {
    return handleApiError(err);
  }
}
