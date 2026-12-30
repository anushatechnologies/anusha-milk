"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { useUIStore } from "@/stores/ui-store";

interface ProductWithVariants {
  id: string;
  code: string;
  name: string;
  category: string;
  shelfLifeDays: number;
  variants: Array<{
    id: string;
    sku: string;
    name: string;
    packSize: string;
    unit: string;
    mrp: string;
    basePrice: string;
    gstPercent: string;
  }>;
}

export default function PackagingPage() {
  const qc = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  const [productId, setProductId] = useState("");
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [packSize, setPackSize] = useState("500");
  const [unit, setUnit] = useState<"ML" | "L" | "G" | "KG">("ML");
  const [mrp, setMrp] = useState("30");
  const [basePrice, setBasePrice] = useState("26");

  const { data: products, isLoading, isError, error, refetch } = useQuery<ProductWithVariants[]>({
    queryKey: ["products"],
    queryFn: async () => {
      const res = await fetch("/api/v1/products");
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to load products");
      return json.data;
    },
  });

  const addVariant = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/v1/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          sku,
          name,
          packSize: Number(packSize),
          unit,
          mrp: Number(mrp),
          basePrice: Number(basePrice),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to add variant");
      return json.data;
    },
    onSuccess: (created) => {
      addToast({ title: "Product variant added", description: created.sku, variant: "success" });
      setSku("");
      setName("");
      qc.invalidateQueries({ queryKey: ["products"] });
    },
    onError: (err: Error) => {
      addToast({ title: "Failed", description: err.message, variant: "destructive" });
    },
  });

  const flatVariants = (products ?? []).flatMap((p) =>
    p.variants.map((v) => ({
      ...v,
      productName: p.name,
      shelfLifeDays: p.shelfLifeDays,
    }))
  );

  const columns: ColumnDef<(typeof flatVariants)[number]>[] = [
    { accessorKey: "sku", header: "SKU" },
    { accessorKey: "productName", header: "Product" },
    { accessorKey: "name", header: "Variant" },
    { id: "pack", header: "Pack Size", cell: ({ row }) => `${row.original.packSize} ${row.original.unit}` },
    { id: "basePrice", header: "Distributor Price", cell: ({ row }) => `₹${Number(row.original.basePrice).toFixed(2)}` },
    { id: "mrp", header: "MRP", cell: ({ row }) => `₹${Number(row.original.mrp).toFixed(2)}` },
    { id: "shelf", header: "Shelf Life", cell: ({ row }) => `${row.original.shelfLifeDays} days` },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Packaging &amp; Product Variants</h1>
        <p className="text-xs text-muted-foreground">
          Configure Milk (500ml/1L/5L), Curd (200g/500g/1kg), and Paneer (200g/500g/1kg) variants and track packaging logs
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-4 w-4 text-primary" />
            Add Configurable Product Variant
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addVariant.mutate();
            }}
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <select
              required
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="h-9 rounded-md border border-border bg-background px-3 text-sm"
            >
              <option value="">Select Product...</option>
              {(products ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input required placeholder="SKU (e.g. MLK-200ML)" value={sku} onChange={(e) => setSku(e.target.value)} className="h-9 rounded-md border border-border bg-background px-3 text-sm" />
            <input required placeholder="Variant Name" value={name} onChange={(e) => setName(e.target.value)} className="h-9 rounded-md border border-border bg-background px-3 text-sm" />
            <div className="flex gap-2">
              <input type="number" step="0.01" required placeholder="Size" value={packSize} onChange={(e) => setPackSize(e.target.value)} className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm" />
              <select value={unit} onChange={(e) => setUnit(e.target.value as typeof unit)} className="h-9 rounded-md border border-border bg-background px-2 text-sm">
                <option value="ML">ML</option>
                <option value="L">L</option>
                <option value="G">G</option>
                <option value="KG">KG</option>
              </select>
            </div>
            <input type="number" step="0.01" required placeholder="Distributor Price (₹)" value={basePrice} onChange={(e) => setBasePrice(e.target.value)} className="h-9 rounded-md border border-border bg-background px-3 text-sm" />
            <input type="number" step="0.01" required placeholder="MRP (₹)" value={mrp} onChange={(e) => setMrp(e.target.value)} className="h-9 rounded-md border border-border bg-background px-3 text-sm" />
            <Button type="submit" disabled={addVariant.isPending}>
              {addVariant.isPending ? "Saving..." : "Add Variant"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : isError ? (
        <ErrorState message={error instanceof Error ? error.message : "Error loading variants"} onRetry={() => refetch()} />
      ) : (
        <DataTable columns={columns} data={flatVariants} searchPlaceholder="Search SKU, product, variant..." />
      )}
    </div>
  );
}
