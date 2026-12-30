"use client";

import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Boxes } from "lucide-react";
import { DataTable } from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { Badge } from "@/components/ui/badge";

interface InventoryLotRow {
  id: string;
  lotNumber: string;
  category: string;
  itemName: string;
  quantityAvailable: string;
  quantityReserved: string;
  unitCost: string;
  expiryDate: string | null;
  location: { code: string; name: string };
}

export default function InventoryPage() {
  const { data, isLoading, isError, error, refetch } = useQuery<InventoryLotRow[]>({
    queryKey: ["inventory-lots"],
    queryFn: async () => {
      const res = await fetch("/api/v1/inventory/lots");
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to load inventory");
      return json.data;
    },
  });

  const columns: ColumnDef<InventoryLotRow>[] = [
    { accessorKey: "lotNumber", header: "Lot #" },
    { accessorKey: "itemName", header: "Item" },
    { accessorKey: "category", header: "Category" },
    { id: "location", header: "Location", cell: ({ row }) => row.original.location.name },
    { id: "avail", header: "Available", cell: ({ row }) => Number(row.original.quantityAvailable).toFixed(2) },
    { id: "res", header: "Reserved", cell: ({ row }) => Number(row.original.quantityReserved).toFixed(2) },
    {
      id: "expiry",
      header: "Expiry (FEFO)",
      cell: ({ row }) => {
        if (!row.original.expiryDate) return "N/A";
        const exp = new Date(row.original.expiryDate);
        const daysLeft = Math.ceil((exp.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
        return (
          <Badge variant={daysLeft <= 2 ? "destructive" : daysLeft <= 4 ? "warning" : "default"}>
            {exp.toISOString().slice(0, 10)} ({daysLeft}d)
          </Badge>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Boxes className="h-5 w-5 text-primary" />
          FEFO Inventory Management
        </h1>
        <p className="text-xs text-muted-foreground">
          Lot-wise stock ordered by First-Expired-First-Out (FEFO) with reservation and expiry alerts
        </p>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : isError ? (
        <ErrorState message={error instanceof Error ? error.message : "Error loading inventory"} onRetry={() => refetch()} />
      ) : (
        <DataTable columns={columns} data={data ?? []} searchPlaceholder="Search lot #, item, location..." />
      )}
    </div>
  );
}
