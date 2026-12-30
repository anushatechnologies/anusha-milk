import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";

export const RecordDistributorPaymentSchema = z.object({
  distributorId: z.string().uuid(),
  amount: z.number().positive(),
  method: z.enum(["CASH", "UPI", "NEFT_RTGS", "CHEQUE", "BANK_TRANSFER"]),
  referenceNo: z.string().optional(),
  invoiceId: z.string().uuid().optional(),
});

export const RecordExpenseSchema = z.object({
  category: z.string().min(2),
  description: z.string().min(2),
  amount: z.number().positive(),
  expenseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export function computeInvoiceSettlement(params: {
  invoiceTotal: number;
  alreadyPaid: number;
  paymentAmount: number;
}): { applyAmount: number; newPaidAmount: number; status: "UNPAID" | "PARTIAL" | "PAID" } {
  const remainingDue = Number((params.invoiceTotal - params.alreadyPaid).toFixed(2));
  const applyAmount = Math.min(remainingDue, params.paymentAmount);
  const newPaidAmount = Number((params.alreadyPaid + applyAmount).toFixed(2));
  const status =
    newPaidAmount >= params.invoiceTotal ? "PAID" : newPaidAmount > 0 ? "PARTIAL" : "UNPAID";
  return { applyAmount, newPaidAmount, status };
}

export async function recordDistributorPayment(
  input: z.infer<typeof RecordDistributorPaymentSchema>,
  actorUserId: string
) {
  const payment = await prisma.$transaction(async (tx) => {
    const dist = await tx.distributor.findUnique({ where: { id: input.distributorId } });
    if (!dist) throw new AppError("NOT_FOUND", "Distributor not found", 404);

    const paymentNumber = `PAY-${Date.now().toString().slice(-7)}`;
    const createdPayment = await tx.payment.create({
      data: {
        paymentNumber,
        distributorId: dist.id,
        amount: input.amount,
        method: input.method,
        referenceNo: input.referenceNo ?? null,
      },
    });

    let remainingToAllocate = input.amount;

    const targetInvoices = input.invoiceId
      ? await tx.invoice.findMany({ where: { id: input.invoiceId, distributorId: dist.id } })
      : await tx.invoice.findMany({
          where: { distributorId: dist.id, status: { in: ["UNPAID", "PARTIAL"] } },
          orderBy: { invoiceDate: "asc" },
        });

    for (const inv of targetInvoices) {
      if (remainingToAllocate <= 0) break;
      const settlement = computeInvoiceSettlement({
        invoiceTotal: Number(inv.totalAmount),
        alreadyPaid: Number(inv.paidAmount),
        paymentAmount: remainingToAllocate,
      });

      if (settlement.applyAmount > 0) {
        await tx.paymentAllocation.create({
          data: {
            paymentId: createdPayment.id,
            invoiceId: inv.id,
            amount: settlement.applyAmount,
          },
        });
        await tx.invoice.update({
          where: { id: inv.id, version: inv.version },
          data: {
            paidAmount: settlement.newPaidAmount,
            status: settlement.status,
            version: { increment: 1 },
          },
        });
        remainingToAllocate = Number((remainingToAllocate - settlement.applyAmount).toFixed(2));
      }
    }

    const nextOutstanding = Math.max(0, Number(dist.outstandingBalance) - input.amount);
    await tx.distributor.update({
      where: { id: dist.id, version: dist.version },
      data: {
        outstandingBalance: nextOutstanding,
        version: { increment: 1 },
      },
    });

    await tx.financialLedger.createMany({
      data: [
        {
          entryDate: new Date(),
          accountName: "Cash & Bank",
          entryType: "DEBIT",
          amount: input.amount,
          referenceType: "Payment",
          referenceId: createdPayment.id,
          narration: `Payment ${paymentNumber} from ${dist.businessName}`,
        },
        {
          entryDate: new Date(),
          accountName: "Accounts Receivable",
          entryType: "CREDIT",
          amount: input.amount,
          referenceType: "Payment",
          referenceId: createdPayment.id,
          narration: `Settlement against ${dist.businessName}`,
        },
      ],
    });

    return createdPayment;
  });

  await recordAuditLog({
    userId: actorUserId,
    action: "DISTRIBUTOR_PAYMENT_POSTED",
    entityType: "Payment",
    entityId: payment.id,
    metadata: { amount: input.amount, method: input.method },
  });

  return payment;
}
