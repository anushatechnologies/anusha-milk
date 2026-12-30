"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FileBarChart2, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";

const REPORT_TYPES = [
  { id: "procurement", label: "Daily Procurement & FAT/SNF" },
  { id: "inventory", label: "FEFO Inventory & Expiry" },
  { id: "sales", label: "Sales & Distributor Orders" },
  { id: "financial", label: "Financial P&L Summary" },
] as const;

export default function ReportsPage() {
  const [reportType, setReportType] = useState<(typeof REPORT_TYPES)[number]["id"]>("procurement");

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["report", reportType],
    queryFn: async () => {
      const res = await fetch(`/api/v1/reports/${reportType}`);
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to load report");
      return json.data;
    },
  });

  function exportJsonCsv() {
    if (!data?.rows) return;
    const rows = data.rows as Array<Record<string, unknown>>;
    if (rows.length === 0) return;
    const headers = Object.keys(rows[0]);
    const csv = [
      headers.join(","),
      ...rows.map((r) => headers.map((h) => JSON.stringify(r[h] ?? "")).join(",")),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dairyflow-${reportType}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <FileBarChart2 className="h-5 w-5 text-primary" />
            Plant Reports &amp; Exports
          </h1>
          <p className="text-xs text-muted-foreground">Procurement, FEFO inventory, sales, and financial P&amp;L reports</p>
        </div>
        <Button variant="outline" onClick={exportJsonCsv} disabled={!data?.rows?.length}>
          <Download className="h-4 w-4" />
          Export CSV / Excel
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {REPORT_TYPES.map((rt) => (
          <Button
            key={rt.id}
            size="sm"
            variant={reportType === rt.id ? "default" : "outline"}
            onClick={() => setReportType(rt.id)}
          >
            {rt.label}
          </Button>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="capitalize">{reportType} Report Preview</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : isError ? (
            <ErrorState message={error instanceof Error ? error.message : "Error"} onRetry={() => refetch()} />
          ) : (
            <pre className="max-h-96 overflow-auto rounded-md bg-muted p-4 text-xs">
              {JSON.stringify(data, null, 2)}
            </pre>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
