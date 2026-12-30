"use client";

import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Truck } from "lucide-react";
import { DataTable } from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { Badge } from "@/components/ui/badge";

interface DispatchRow {
  id: string;
  dispatchNumber: string;
  dispatchDate: string;
  status: string;
  vehicle: { vehicleNumber: string; vehicleType: string };
  _count: { items: number };
}

export default function DispatchPage() {
  const { data, isLoading, isError, error, refetch } = useQuery<DispatchRow[]>({
    queryKey: ["dispatches"],
    queryFn: async () => {
      const res = await fetch("/api/v1/dispatches");
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to load dispatches");
      return json.data;
    },
  });

  const columns: ColumnDef<DispatchRow>[] = [
    { accessorKey: "dispatchNumber", header: "Dispatch #" },
    { id: "vehicle", header: "Vehicle", cell: ({ row }) => `${row.original.vehicle.vehicleNumber} (${row.original.vehicle.vehicleType})` },
    { id: "date", header: "Dispatch Date", cell: ({ row }) => new Date(row.original.dispatchDate).toISOString().slice(0, 10) },
    { id: "items", header: "Picking Items", cell: ({ row }) => row.original._count.items },
    { id: "status", header: "Status", cell: ({ row }) => <Badge variant={row.original.status === "DELIVERED" ? "default" : "warning"}>{row.original.status}</Badge> },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Truck className="h-5 w-5 text-primary" />
          Dispatch &amp; Logistics
        </h1>
        <p className="text-xs text-muted-foreground">Refrigerated vehicles, driver assignment, picking lists, and delivery confirmations</p>
      </div>
      {isLoading ? <Skeleton className="h-64 w-full" /> : isError ? <ErrorState message={error instanceof Error ? error.message : "Error"} onRetry={() => refetch()} /> : <DataTable columns={columns} data={data ?? []} searchPlaceholder="Search dispatch #, vehicle..." />}
    </div>
  );
}
