"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Droplets,
  Factory,
  IndianRupee,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Boxes,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { useUIStore } from "@/stores/ui-store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { EmptyState } from "@/components/ui/empty-state";
import type { DashboardSummary } from "@/server/modules/dashboard/dashboard.service";

function getRangeDates(preset: "today" | "7d" | "30d") {
  const to = new Date();
  const from = new Date();
  if (preset === "7d") from.setDate(to.getDate() - 6);
  if (preset === "30d") from.setDate(to.getDate() - 29);
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}

export default function DashboardPage() {
  const preset = useUIStore((s) => s.dateRangePreset);
  const { from, to } = getRangeDates(preset);

  const { data, isLoading, isError, error, refetch } = useQuery<DashboardSummary>({
    queryKey: ["dashboard-summary", from, to],
    queryFn: async () => {
      const res = await fetch(`/api/v1/dashboard/summary?from=${from}&to=${to}`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error?.message ?? "Failed to fetch dashboard summary");
      }
      return json.data;
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-72 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <ErrorState
        title="Dashboard unavailable"
        message={error instanceof Error ? error.message : "Please sign in to view plant metrics."}
        onRetry={() => refetch()}
      />
    );
  }

  const k = data.kpis;
  const kpiCards = [
    {
      label: "Milk Collected",
      value: `${k.milkCollectedLiters.toLocaleString("en-IN")} L`,
      sub: `Approved ${k.approvedMilkLiters} L · Reject/Hold ${k.rejectedOrHoldMilkLiters} L`,
      icon: Droplets,
    },
    {
      label: "Morning vs Evening",
      value: `${k.morningCollectionLiters} / ${k.eveningCollectionLiters} L`,
      sub: "Shift-wise raw procurement",
      icon: Clock,
    },
    {
      label: "Production & Yield",
      value: `${k.productionUnitsKg} kg`,
      sub: `Yield ${k.productionYieldPct}% · Wastage ${k.wastageKg} kg`,
      icon: Factory,
    },
    {
      label: "Revenue & Expenses",
      value: `₹${k.dailyRevenueInr.toLocaleString("en-IN")}`,
      sub: `Expenses ₹${k.expensesInr.toLocaleString("en-IN")}`,
      icon: IndianRupee,
    },
    {
      label: "Outstanding Receivables",
      value: `₹${k.outstandingPaymentsInr.toLocaleString("en-IN")}`,
      sub: `${k.pendingOrdersCount} pending distributor orders`,
      icon: IndianRupee,
    },
    {
      label: "Finished Goods Stock",
      value: `${k.finishedGoodsUnits.toLocaleString("en-IN")} units`,
      sub: "FEFO cold-room available",
      icon: Boxes,
    },
    {
      label: "Expiry Alerts (≤3d)",
      value: `${k.expiringLotsCount}`,
      sub: "Lots requiring FEFO dispatch",
      icon: AlertTriangle,
    },
    {
      label: "Pending Approvals",
      value: `${k.pendingApprovalsCount}`,
      sub: "QC, Production & AI Plans",
      icon: CheckCircle2,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Plant Operations Dashboard</h1>
          <p className="text-xs text-muted-foreground">
            Live metrics from {data.range.from} to {data.range.to}
          </p>
        </div>
        <Badge variant="default">Central Plant · 1,000–5,000 L/day</Badge>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((c) => {
          const Icon = c.icon;
          return (
            <Card key={c.label}>
              <CardHeader className="flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  {c.label}
                </CardTitle>
                <Icon className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold tabular-nums">{c.value}</p>
                <p className="mt-1 text-xs text-muted-foreground tabular-nums">{c.sub}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Morning vs Evening Milk Collection (Liters)</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            {data.collectionTrend.length === 0 ? (
              <EmptyState
                title="No collection data in range"
                description="Record morning or evening milk collections to visualize shift trends."
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.collectionTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="morningLiters" name="Morning (L)" fill="#137C55" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="eveningLiters" name="Evening (L)" fill="#4FA882" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Product-Wise Sales Revenue (INR)</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            {data.productSalesBreakdown.length === 0 ? (
              <EmptyState
                title="No sales orders in range"
                description="Approved distributor orders for Milk, Curd, and Paneer will appear here."
              />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.productSalesBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="product" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="revenueInr" name="Revenue (₹)" fill="#137C55" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Action Panels */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>FEFO Expiry Alerts</CardTitle>
          </CardHeader>
          <CardContent>
            {data.expiryAlerts.length === 0 ? (
              <p className="text-xs text-muted-foreground">No inventory lots expiring within 3 days.</p>
            ) : (
              <div className="divide-y divide-border text-sm">
                {data.expiryAlerts.map((lot) => (
                  <div key={lot.id} className="flex items-center justify-between py-2">
                    <div>
                      <p className="font-medium">{lot.itemName}</p>
                      <p className="text-xs text-muted-foreground">Lot {lot.lotNumber}</p>
                    </div>
                    <div className="text-right tabular-nums">
                      <Badge variant="warning">Exp {lot.expiryDate}</Badge>
                      <p className="mt-0.5 text-xs text-muted-foreground">{lot.quantityAvailable} units</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pending Approvals Queue</CardTitle>
          </CardHeader>
          <CardContent>
            {data.pendingApprovals.length === 0 ? (
              <p className="text-xs text-muted-foreground">All milk QC, production batches, and AI plans are up to date.</p>
            ) : (
              <div className="divide-y divide-border text-sm">
                {data.pendingApprovals.map((item) => (
                  <div key={item.id} className="flex items-center justify-between py-2">
                    <span className="font-medium">{item.title}</span>
                    <Badge variant="neutral">{item.type}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
