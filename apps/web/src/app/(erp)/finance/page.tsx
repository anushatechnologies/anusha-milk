"use client";

import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { IndianRupee } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { Badge } from "@/components/ui/badge";

interface LedgerResponse {
  pnl: {
    totalRevenue: number;
    totalProcurementCost: number;
    totalExpenses: number;
    netProfit: number;
  };
  entries: Array<{
    id: string;
    entryDate: string;
    accountName: string;
    entryType: "DEBIT" | "CREDIT";
    amount: string;
    narration: string;
  }>;
}

export default function FinancePage() {
  const { data, isLoading, isError, error, refetch } = useQuery<LedgerResponse>({
    queryKey: ["finance-ledger"],
    queryFn: async () => {
      const res = await fetch("/api/v1/finance/ledger");
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to load ledger");
      return json.data;
    },
  });

  const columns: ColumnDef<LedgerResponse["entries"][number]>[] = [
    { id: "date", header: "Date", cell: ({ row }) => new Date(row.original.entryDate).toLocaleDateString("en-IN") },
    { accessorKey: "accountName", header: "Account" },
    {
      id: "type",
      header: "Type",
      cell: ({ row }) => <Badge variant={row.original.entryType === "CREDIT" ? "default" : "neutral"}>{row.original.entryType}</Badge>,
    },
    { id: "amount", header: "Amount", cell: ({ row }) => `₹${Number(row.original.amount).toLocaleString("en-IN")}` },
    { accessorKey: "narration", header: "Narration" },
  ];

  if (isLoading) return <Skeleton className="h-72 w-full" />;
  if (isError || !data) return <ErrorState message={error instanceof Error ? error.message : "Error"} onRetry={() => refetch()} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <IndianRupee className="h-5 w-5 text-primary" />
          Finance, Accounting &amp; P&amp;L
        </h1>
        <p className="text-xs text-muted-foreground">Invoices, distributor settlements, farmer payouts, expenses, and double-entry ledger</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card><CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground">Total Billed Revenue</CardTitle></CardHeader><CardContent><p className="text-2xl font-semibold tabular-nums">₹{data.pnl.totalRevenue.toLocaleString("en-IN")}</p></CardContent></Card>
        <Card><CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground">Procurement Payouts</CardTitle></CardHeader><CardContent><p className="text-2xl font-semibold tabular-nums">₹{data.pnl.totalProcurementCost.toLocaleString("en-IN")}</p></CardContent></Card>
        <Card><CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground">Plant Expenses</CardTitle></CardHeader><CardContent><p className="text-2xl font-semibold tabular-nums">₹{data.pnl.totalExpenses.toLocaleString("en-IN")}</p></CardContent></Card>
        <Card><CardHeader className="pb-1"><CardTitle className="text-xs text-muted-foreground">Net Profit / Loss</CardTitle></CardHeader><CardContent><p className="text-2xl font-semibold tabular-nums text-primary">₹{data.pnl.netProfit.toLocaleString("en-IN")}</p></CardContent></Card>
      </div>

      <DataTable columns={columns} data={data.entries} searchPlaceholder="Search account, narration..." />
    </div>
  );
}
