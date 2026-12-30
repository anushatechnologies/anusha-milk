"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { ClipboardList, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { Badge } from "@/components/ui/badge";
import { useUIStore } from "@/stores/ui-store";

interface OrderRow {
  id: string;
  orderNumber: string;
  orderDate: string;
  status: string;
  grandTotal: string;
  distributor: { code: string; businessName: string };
}

export default function OrdersPage() {
  const qc = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  const { data, isLoading, isError, error, refetch } = useQuery<OrderRow[]>({
    queryKey: ["orders"],
    queryFn: async () => {
      const res = await fetch("/api/v1/orders");
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to load orders");
      return json.data;
    },
  });

  const approveOrder = useMutation({
    mutationFn: async (orderId: string) => {
      const res = await fetch(`/api/v1/orders/${orderId}/approve`, { method: "POST" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Approval failed");
      return json.data;
    },
    onSuccess: (res) => {
      addToast({ title: "Order approved & FEFO stock reserved", description: `Invoice ${res.invoice.invoiceNumber} generated`, variant: "success" });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (err: Error) => {
      addToast({ title: "Approval blocked", description: err.message, variant: "destructive" });
    },
  });

  const columns: ColumnDef<OrderRow>[] = [
    { accessorKey: "orderNumber", header: "Order #" },
    { id: "dist", header: "Distributor", cell: ({ row }) => row.original.distributor.businessName },
    { id: "date", header: "Order Date", cell: ({ row }) => new Date(row.original.orderDate).toISOString().slice(0, 10) },
    { id: "total", header: "Grand Total", cell: ({ row }) => `₹${Number(row.original.grandTotal).toLocaleString("en-IN")}` },
    {
      id: "status",
      header: "Status",
      cell: ({ row }) => <Badge variant={row.original.status === "APPROVED" ? "default" : "warning"}>{row.original.status}</Badge>,
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) =>
        row.original.status === "PENDING" ? (
          <Button size="sm" variant="outline" onClick={() => approveOrder.mutate(row.original.id)}>
            <Check className="h-3.5 w-3.5 text-primary" />
            Approve &amp; Reserve FEFO
          </Button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <ClipboardList className="h-5 w-5 text-primary" />
          Sales &amp; Order Management
        </h1>
        <p className="text-xs text-muted-foreground">Distributor orders, credit limit checks, FEFO reservation &amp; GST invoicing</p>
      </div>
      {isLoading ? <Skeleton className="h-64 w-full" /> : isError ? <ErrorState message={error instanceof Error ? error.message : "Error"} onRetry={() => refetch()} /> : <DataTable columns={columns} data={data ?? []} searchPlaceholder="Search order #, distributor..." />}
    </div>
  );
}
