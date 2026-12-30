import { describe, expect, it } from "vitest";
import { checkCreditLimit } from "../../sales/sales.service";
import { computeInvoiceSettlement } from "../finance.service";

describe("Phase 7 Sales Credit & Payment Reconciliation", () => {
  it("enforces distributor credit limit before placing an order", () => {
    expect(() =>
      checkCreditLimit({
        creditLimit: 100000,
        outstandingBalance: 85000,
        orderGrandTotal: 20000,
      })
    ).toThrow(/exceeds available credit limit/);

    expect(() =>
      checkCreditLimit({
        creditLimit: 100000,
        outstandingBalance: 80000,
        orderGrandTotal: 20000,
      })
    ).not.toThrow();
  });

  it("allocates partial and full payments accurately against invoices", () => {
    const partial = computeInvoiceSettlement({
      invoiceTotal: 10000,
      alreadyPaid: 2000,
      paymentAmount: 5000,
    });
    expect(partial).toEqual({ applyAmount: 5000, newPaidAmount: 7000, status: "PARTIAL" });

    const full = computeInvoiceSettlement({
      invoiceTotal: 10000,
      alreadyPaid: 7000,
      paymentAmount: 4000,
    });
    expect(full).toEqual({ applyAmount: 3000, newPaidAmount: 10000, status: "PAID" });
  });
});
