"use client";

import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { ShieldCheck } from "lucide-react";
import { DataTable } from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";

interface QualityCheckRow {
  id: string;
  referenceType: string;
  referenceId: string;
  overallStatus: "PENDING" | "APPROVED" | "REJECTED" | "HOLD";
  notes: string | null;
  checkedAt: string;
  results: Array<{
    id: string;
    measuredValue: string;
    isPass: boolean;
    parameter: { code: string; name: string; unit: string };
  }>;
}

export default function QualityPage() {
  const { data, isLoading, isError, error, refetch } = useQuery<QualityCheckRow[]>({
    queryKey: ["quality-checks"],
    queryFn: async () => {
      const res = await fetch("/api/v1/quality/checks");
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to load quality checks");
      return json.data;
    },
  });

  const columns: ColumnDef<QualityCheckRow>[] = [
    { accessorKey: "referenceType", header: "Target Type" },
    {
      id: "params",
      header: "Parameters",
      cell: ({ row }) =>
        row.original.results
          .map((r) => `${r.parameter.name}: ${r.measuredValue}${r.parameter.unit}`)
          .join(" · "),
    },
    {
      id: "status",
      header: "Status",
      cell: ({ row }) => {
        const s = row.original.overallStatus;
        return (
          <Badge variant={s === "APPROVED" ? "default" : s === "REJECTED" ? "destructive" : "warning"}>
            {s}
          </Badge>
        );
      },
    },
    {
      id: "checkedAt",
      header: "Checked At",
      cell: ({ row }) => new Date(row.original.checkedAt).toLocaleString("en-IN"),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            Quality Management
          </h1>
          <p className="text-xs text-muted-foreground">
            FAT, SNF, acidity, temperature, density, and adulteration testing records
          </p>
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : isError ? (
        <ErrorState message={error instanceof Error ? error.message : "Error loading QC"} onRetry={() => refetch()} />
      ) : (data ?? []).length === 0 ? (
        <EmptyState
          title="No standalone QC checks yet"
          description="Quality checks for raw milk, silos, and production batches will appear here once recorded."
        />
      ) : (
        <DataTable columns={columns} data={data ?? []} searchPlaceholder="Search QC checks..." />
      )}
    </div>
  );
}
