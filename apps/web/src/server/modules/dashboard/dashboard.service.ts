import { prisma } from "@/lib/prisma";

export interface DashboardSummary {
  range: { from: string; to: string };
  kpis: {
    milkCollectedLiters: number;
    approvedMilkLiters: number;
    rejectedOrHoldMilkLiters: number;
    morningCollectionLiters: number;
    eveningCollectionLiters: number;
    productionUnitsKg: number;
    productionYieldPct: number;
    wastageKg: number;
    dailyRevenueInr: number;
    expensesInr: number;
    outstandingPaymentsInr: number;
    pendingOrdersCount: number;
    finishedGoodsUnits: number;
    expiringLotsCount: number;
    pendingApprovalsCount: number;
  };
  collectionTrend: Array<{
    date: string;
    morningLiters: number;
    eveningLiters: number;
  }>;
  productSalesBreakdown: Array<{
    product: string;
    revenueInr: number;
    units: number;
  }>;
  expiryAlerts: Array<{
    id: string;
    lotNumber: string;
    itemName: string;
    quantityAvailable: number;
    expiryDate: string;
  }>;
  pendingApprovals: Array<{
    id: string;
    type: "MILK_QC" | "PRODUCTION_BATCH" | "AI_PLAN";
    title: string;
    createdAt: string;
  }>;
}

export async function getDashboardSummary(fromDate: Date, toDate: Date): Promise<DashboardSummary> {
  const expiryHorizon = new Date();
  expiryHorizon.setDate(expiryHorizon.getDate() + 3);

  const [
    collections,
    batches,
    orders,
    invoices,
    expenses,
    distributors,
    finishedLots,
    expiringLots,
    pendingMilkCount,
    pendingBatchCount,
    pendingAiPlans,
    orderItems,
  ] = await Promise.all([
    prisma.milkCollection.findMany({
      where: { collectionDate: { gte: fromDate, lte: toDate } },
      select: {
        collectionDate: true,
        shift: true,
        quantityLiters: true,
        approvalStatus: true,
      },
    }),
    prisma.productionBatch.findMany({
      where: { productionDate: { gte: fromDate, lte: toDate } },
      select: {
        expectedYieldKg: true,
        actualYieldKg: true,
        wastageKg: true,
        status: true,
      },
    }),
    prisma.salesOrder.findMany({
      where: { orderDate: { gte: fromDate, lte: toDate } },
      select: { status: true, grandTotal: true },
    }),
    prisma.invoice.aggregate({
      where: { invoiceDate: { gte: fromDate, lte: toDate } },
      _sum: { totalAmount: true },
    }),
    prisma.expense.aggregate({
      where: { expenseDate: { gte: fromDate, lte: toDate } },
      _sum: { amount: true },
    }),
    prisma.distributor.aggregate({
      where: { isActive: true, deletedAt: null },
      _sum: { outstandingBalance: true },
    }),
    prisma.inventoryLot.aggregate({
      where: { category: "FINISHED_GOOD", quantityAvailable: { gt: 0 } },
      _sum: { quantityAvailable: true },
    }),
    prisma.inventoryLot.findMany({
      where: {
        quantityAvailable: { gt: 0 },
        expiryDate: { lte: expiryHorizon },
      },
      orderBy: { expiryDate: "asc" },
      take: 6,
      select: {
        id: true,
        lotNumber: true,
        itemName: true,
        quantityAvailable: true,
        expiryDate: true,
      },
    }),
    prisma.milkCollection.findMany({
      where: { approvalStatus: "PENDING" },
      take: 5,
      orderBy: { createdAt: "desc" },
      select: { id: true, receiptNumber: true, quantityLiters: true, createdAt: true },
    }),
    prisma.productionBatch.findMany({
      where: { status: "QC_PENDING" },
      take: 5,
      orderBy: { createdAt: "desc" },
      select: { id: true, batchNumber: true, createdAt: true },
    }),
    prisma.aIProductionPlan.findMany({
      where: { status: "DRAFT" },
      take: 5,
      orderBy: { createdAt: "desc" },
      select: { id: true, planDate: true, createdAt: true },
    }),
    prisma.salesOrderItem.findMany({
      where: { salesOrder: { orderDate: { gte: fromDate, lte: toDate } } },
      select: {
        orderedQty: true,
        lineTotal: true,
        productVariant: { select: { product: { select: { name: true } } } },
      },
    }),
  ]);

  let milkCollectedLiters = 0;
  let approvedMilkLiters = 0;
  let rejectedOrHoldMilkLiters = 0;
  let morningCollectionLiters = 0;
  let eveningCollectionLiters = 0;

  const trendMap = new Map<string, { morningLiters: number; eveningLiters: number }>();

  for (const c of collections) {
    const qty = Number(c.quantityLiters);
    milkCollectedLiters += qty;
    if (c.approvalStatus === "APPROVED") approvedMilkLiters += qty;
    if (c.approvalStatus === "REJECTED" || c.approvalStatus === "HOLD") {
      rejectedOrHoldMilkLiters += qty;
    }
    if (c.shift === "MORNING") morningCollectionLiters += qty;
    if (c.shift === "EVENING") eveningCollectionLiters += qty;

    const dateKey = c.collectionDate.toISOString().slice(0, 10);
    const prev = trendMap.get(dateKey) ?? { morningLiters: 0, eveningLiters: 0 };
    if (c.shift === "MORNING") prev.morningLiters += qty;
    else prev.eveningLiters += qty;
    trendMap.set(dateKey, prev);
  }

  let expectedYield = 0;
  let actualYield = 0;
  let wastageKg = 0;
  for (const b of batches) {
    expectedYield += Number(b.expectedYieldKg);
    actualYield += Number(b.actualYieldKg ?? b.expectedYieldKg);
    wastageKg += Number(b.wastageKg);
  }

  const productionYieldPct =
    expectedYield > 0 ? Number(((actualYield / expectedYield) * 100).toFixed(1)) : 0;

  const productSalesMap = new Map<string, { revenueInr: number; units: number }>();
  for (const item of orderItems) {
    const name = item.productVariant.product.name;
    const prev = productSalesMap.get(name) ?? { revenueInr: 0, units: 0 };
    prev.revenueInr += Number(item.lineTotal);
    prev.units += item.orderedQty;
    productSalesMap.set(name, prev);
  }

  const pendingApprovals = [
    ...pendingMilkCount.map((m) => ({
      id: m.id,
      type: "MILK_QC" as const,
      title: `Milk QC ${m.receiptNumber} (${Number(m.quantityLiters).toFixed(1)} L)`,
      createdAt: m.createdAt.toISOString(),
    })),
    ...pendingBatchCount.map((b) => ({
      id: b.id,
      type: "PRODUCTION_BATCH" as const,
      title: `Batch QC Release ${b.batchNumber}`,
      createdAt: b.createdAt.toISOString(),
    })),
    ...pendingAiPlans.map((p) => ({
      id: p.id,
      type: "AI_PLAN" as const,
      title: `AI Production Plan (${p.planDate.toISOString().slice(0, 10)})`,
      createdAt: p.createdAt.toISOString(),
    })),
  ];

  return {
    range: {
      from: fromDate.toISOString().slice(0, 10),
      to: toDate.toISOString().slice(0, 10),
    },
    kpis: {
      milkCollectedLiters: Number(milkCollectedLiters.toFixed(2)),
      approvedMilkLiters: Number(approvedMilkLiters.toFixed(2)),
      rejectedOrHoldMilkLiters: Number(rejectedOrHoldMilkLiters.toFixed(2)),
      morningCollectionLiters: Number(morningCollectionLiters.toFixed(2)),
      eveningCollectionLiters: Number(eveningCollectionLiters.toFixed(2)),
      productionUnitsKg: Number(actualYield.toFixed(2)),
      productionYieldPct,
      wastageKg: Number(wastageKg.toFixed(2)),
      dailyRevenueInr: Number(invoices._sum.totalAmount ?? 0),
      expensesInr: Number(expenses._sum.amount ?? 0),
      outstandingPaymentsInr: Number(distributors._sum.outstandingBalance ?? 0),
      pendingOrdersCount: orders.filter((o) => o.status === "PENDING").length,
      finishedGoodsUnits: Number(finishedLots._sum.quantityAvailable ?? 0),
      expiringLotsCount: expiringLots.length,
      pendingApprovalsCount: pendingApprovals.length,
    },
    collectionTrend: Array.from(trendMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, val]) => ({ date, ...val })),
    productSalesBreakdown: Array.from(productSalesMap.entries()).map(([product, val]) => ({
      product,
      ...val,
    })),
    expiryAlerts: expiringLots.map((l) => ({
      id: l.id,
      lotNumber: l.lotNumber,
      itemName: l.itemName,
      quantityAvailable: Number(l.quantityAvailable),
      expiryDate: l.expiryDate ? l.expiryDate.toISOString().slice(0, 10) : "N/A",
    })),
    pendingApprovals,
  };
}
