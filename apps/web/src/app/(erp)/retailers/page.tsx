"use client";

import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { ShoppingBag } from "lucide-react";
import { DataTable } from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";

interface RetailerRow {
  id: string;
  shopName: string;
  ownerName: string;
  phone: string;
  routeName: string | null;
  address: string;
  distributor: { code: string; businessName: string };
}

export default function RetailersPage() {
  const { data, isLoading, isError, error, refetch } = useQuery<RetailerRow[]>({
    queryKey: ["retailers"],
    queryFn: async () => {
      const res = await fetch("/api/v1/retailers");
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to load retailers");
      return json.data;
    },
  });

  const columns: ColumnDef<RetailerRow>[] = [
    { accessorKey: "shopName", header: "Shop Name" },
    { accessorKey: "ownerName", header: "Owner" },
    { accessorKey: "phone", header: "Phone" },
    { id: "route", header: "Route", cell: ({ row }) => row.original.routeName ?? "—" },
    { id: "distributor", header: "Linked Distributor", cell: ({ row }) => row.original.distributor.businessName },
    { accessorKey: "address", header: "Address" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <ShoppingBag className="h-5 w-5 text-primary" />
          Retailer Network
        </h1>
        <p className="text-xs text-muted-foreground">Retail shops linked to distributors and delivery routes</p>
      </div>
      {isLoading ? <Skeleton className="h-64 w-full" /> : isError ? <ErrorState message={error instanceof Error ? error.message : "Error"} onRetry={() => refetch()} /> : <DataTable columns={columns} data={data ?? []} searchPlaceholder="Search shops, routes..." />}
    </div>
  );
}
