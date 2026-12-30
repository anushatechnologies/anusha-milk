import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api-response";
import { recordAuditLog } from "@/lib/audit";
import { reserveInventoryFefo } from "@/server/modules/inventory/inventory.service";

export const CreateOrderSchema = z.object({
  distributorId: z.string().uuid().optional(),
  deliveryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  notes: z.string().optional(),
  items: z
    .array(
      z.object({
        productVariantId: z.string().uuid(),
        quantity: z.number().int().positive(),
      })
    )
    .min(1),
});

export function checkCreditLimit(params: {
  creditLimit: number;
  outstandingBalance: number;
  orderGrandTotal: number;
}): void {
  if (params.creditLimit <= 0) return;
  if (params.outstandingBalance + params.orderGrandTotal > params.creditLimit) {
    throw new AppError(
      "CREDIT_LIMIT_EXCEEDED",
      `Order total ₹${params.orderGrandTotal.toFixed(2)} exceeds available credit limit.`,
      409
    );
  }
}

export async function placeSalesOrder(
  input: z.infer<typeof CreateOrderSchema>,
  distributorId: string,
  actorUserId: string
) {
  const distributor = await prisma.distributor.findUnique({
    where: { id: distributorId },
    include: { priceLists: true },
  });
  if (!distributor || !distributor.isActive) {
    throw new AppError("NOT_FOUND", "Active distributor not found", 404);
  }

  const priceMap = new Map(
    distributor.priceLists.map((pl) => [pl.productVariantId, Number(pl.customPrice)])
  );

  const variantIds = input.items.map((i) => i.productVariantId);
  const variants = await prisma.productVariant.findMany({
    where: { id: { in: variantIds }, isActive: true },
  });
  const variantMap = new Map(variants.map((v) => [v.id, v]));

  let subtotal = 0;
  let taxTotal = 0;

  const lineItems = input.items.map((item) => {
    const variant = variantMap.get(item.productVariantId);
    if (!variant) {
      throw new AppError("NOT_FOUND", `Product variant ${item.productVariantId} not found`, 404);
    }
    const unitPrice = priceMap.get(variant.id) ?? Number(variant.basePrice);
    const base = unitPrice * item.quantity;
    const taxAmount = Number(((base * Number(variant.gstPercent)) / 100).toFixed(2));
    const lineTotal = Number((base + taxAmount).toFixed(2));

    subtotal += base;
    taxTotal += taxAmount;

    return {
      productVariantId: variant.id,
      orderedQty: item.quantity,
      unitPrice,
      taxAmount,
      lineTotal,
    };
  });

  const grandTotal = Number((subtotal + taxTotal).toFixed(2));
  checkCreditLimit({
    creditLimit: Number(distributor.creditLimit),
    outstandingBalance: Number(distributor.outstandingBalance),
    orderGrandTotal: grandTotal,
  });

  const orderNumber = `ORD-${Date.now().toString().slice(-7)}-${Math.floor(10 + Math.random() * 90)}`;

  const order = await prisma.salesOrder.create({
    data: {
      orderNumber,
      distributorId,
      orderDate: new Date(),
      deliveryDate: input.deliveryDate ? new Date(`${input.deliveryDate}T00:00:00.000Z`) : null,
      subtotal: Number(subtotal.toFixed(2)),
      taxTotal: Number(taxTotal.toFixed(2)),
      grandTotal,
      notes: input.notes ?? null,
      items: { create: lineItems },
    },
    include: {
      distributor: { select: { code: true, businessName: true } },
      items: { include: { productVariant: { select: { sku: true, name: true } } } },
    },
  });

  await recordAuditLog({
    userId: actorUserId,
    action: "SALES_ORDER_PLACED",
    entityType: "SalesOrder",
    entityId: order.id,
    metadata: { orderNumber, grandTotal },
  });

  return order;
}

export async function approveSalesOrder(orderId: string, actorUserId: string) {
  const result = await prisma.$transaction(async (tx) => {
    const order = await tx.salesOrder.findUnique({
      where: { id: orderId },
      include: {
        distributor: true,
        items: { include: { productVariant: true } },
      },
    });
    if (!order) throw new AppError("NOT_FOUND", "Sales order not found", 404);
    if (order.status !== "PENDING") {
      throw new AppError("INVALID_STATE", `Order is already ${order.status}`, 409);
    }

    // Reserve FEFO inventory for every order line
    for (const item of order.items) {
      await reserveInventoryFefo(tx, item.productVariantId, item.orderedQty, order.id);
      await tx.salesOrderItem.update({
        where: { id: item.id },
        data: { fulfilledQty: item.orderedQty },
      });
    }

    const updatedOrder = await tx.salesOrder.update({
      where: { id: order.id, version: order.version },
      data: { status: "APPROVED", version: { increment: 1 } },
    });

    // Generate GST Invoice
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + order.distributor.paymentTermsDays);

    const invoiceNumber = `INV-${Date.now().toString().slice(-7)}`;
    const invoice = await tx.invoice.create({
      data: {
        invoiceNumber,
        distributorId: order.distributorId,
        salesOrderId: order.id,
        invoiceDate: new Date(),
        dueDate,
        totalAmount: order.grandTotal,
        items: {
          create: order.items.map((i) => ({
            description: i.productVariant.name,
            quantity: i.orderedQty,
            unitPrice: i.unitPrice,
            taxAmount: i.taxAmount,
            lineTotal: i.lineTotal,
          })),
        },
      },
    });

    // Increment distributor outstanding balance & post ledger entries
    await tx.distributor.update({
      where: { id: order.distributorId, version: order.distributor.version },
      data: {
        outstandingBalance: Number(order.distributor.outstandingBalance) + Number(order.grandTotal),
        version: { increment: 1 },
      },
    });

    await tx.financialLedger.createMany({
      data: [
        {
          entryDate: new Date(),
          accountName: "Accounts Receivable",
          entryType: "DEBIT",
          amount: order.grandTotal,
          referenceType: "Invoice",
          referenceId: invoice.id,
          narration: `Invoice ${invoiceNumber} for ${order.distributor.businessName}`,
        },
        {
          entryDate: new Date(),
          accountName: "Sales Revenue",
          entryType: "CREDIT",
          amount: order.grandTotal,
          referenceType: "Invoice",
          referenceId: invoice.id,
          narration: `Sales order ${order.orderNumber}`,
        },
      ],
    });

    return { order: updatedOrder, invoice };
  });

  await recordAuditLog({
    userId: actorUserId,
    action: "SALES_ORDER_APPROVED",
    entityType: "SalesOrder",
    entityId: orderId,
    metadata: { invoiceNumber: result.invoice.invoiceNumber },
  });

  return result;
}
