import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";
import { RecordExpenseSchema } from "@/server/modules/finance/finance.service";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "finance:read");

    const expenses = await prisma.expense.findMany({
      orderBy: { expenseDate: "desc" },
      take: 100,
    });
    return ok(expenses);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "finance:write");

    const body = await req.json();
    const input = RecordExpenseSchema.parse(body);

    const expense = await prisma.expense.create({
      data: {
        category: input.category,
        description: input.description,
        amount: input.amount,
        expenseDate: new Date(`${input.expenseDate}T00:00:00.000Z`),
      },
    });

    return ok(expense, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
