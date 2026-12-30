"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Factory, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { Badge } from "@/components/ui/badge";
import { useUIStore } from "@/stores/ui-store";

interface BatchRow {
  id: string;
  batchNumber: string;
  productionDate: string;
  plannedMilkL: string;
  expectedYieldKg: string;
  actualYieldKg: string | null;
  wastageKg: string;
  status: string;
  recipe: { name: string; product: { id: string; name: string } };
}

export default function ProductionPage() {
  const qc = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  const [recipeId, setRecipeId] = useState("");
  const [tankId, setTankId] = useState("");
  const [plannedMilkL, setPlannedMilkL] = useState("200");

  const { data: batches, isLoading, isError, error, refetch } = useQuery<BatchRow[]>({
    queryKey: ["production-batches"],
    queryFn: async () => {
      const res = await fetch("/api/v1/production/batches");
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to load batches");
      return json.data;
    },
  });

  const { data: recipes } = useQuery<Array<{ id: string; name: string; product: { name: string } }>>({
    queryKey: ["recipes"],
    queryFn: async () => (await (await fetch("/api/v1/recipes")).json()).data ?? [],
  });

  const { data: tanks } = useQuery<Array<{ id: string; tankCode: string; currentVolumeLiters: string }>>({
    queryKey: ["tanks"],
    queryFn: async () => (await (await fetch("/api/v1/tanks")).json()).data ?? [],
  });

  const createBatch = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/v1/production/batches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipeId,
          tankId: tankId || undefined,
          plannedMilkL: Number(plannedMilkL),
          productionDate: new Date().toISOString().slice(0, 10),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to start batch");
      return json.data;
    },
    onSuccess: (created) => {
      addToast({ title: "Production batch started", description: created.batchNumber, variant: "success" });
      qc.invalidateQueries({ queryKey: ["production-batches"] });
      qc.invalidateQueries({ queryKey: ["tanks"] });
    },
    onError: (err: Error) => {
      addToast({ title: "Batch creation failed", description: err.message, variant: "destructive" });
    },
  });

  const completeBatch = useMutation({
    mutationFn: async (batch: BatchRow) => {
      const res = await fetch(`/api/v1/production/batches/${batch.id}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          actualMilkL: Number(batch.plannedMilkL),
          actualYieldKg: Number(batch.expectedYieldKg),
          wastageKg: 1.5,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to complete batch");
      return json.data;
    },
    onSuccess: () => {
      addToast({ title: "Batch moved to QC Pending", variant: "success" });
      qc.invalidateQueries({ queryKey: ["production-batches"] });
    },
  });

  const columns: ColumnDef<BatchRow>[] = [
    { accessorKey: "batchNumber", header: "Batch #" },
    { id: "product", header: "Product / Recipe", cell: ({ row }) => `${row.original.recipe.product.name} · ${row.original.recipe.name}` },
    { id: "milk", header: "Milk (L)", cell: ({ row }) => Number(row.original.plannedMilkL).toFixed(1) },
    { id: "yield", header: "Expected / Actual (kg)", cell: ({ row }) => `${Number(row.original.expectedYieldKg).toFixed(1)} / ${row.original.actualYieldKg ? Number(row.original.actualYieldKg).toFixed(1) : "—"}` },
    {
      id: "status",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={row.original.status === "APPROVED" ? "default" : row.original.status === "REJECTED" ? "destructive" : "warning"}>
          {row.original.status}
        </Badge>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) =>
        row.original.status === "IN_PROGRESS" ? (
          <Button size="sm" variant="outline" onClick={() => completeBatch.mutate(row.original)}>
            <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
            Complete
          </Button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Production Management</h1>
        <p className="text-xs text-muted-foreground">
          Plan and execute Milk, Curd, and Paneer batches with tank milk allocation, yield &amp; wastage tracking
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Factory className="h-4 w-4 text-primary" />
            Start New Production Batch
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createBatch.mutate();
            }}
            className="grid gap-3 sm:grid-cols-4"
          >
            <select
              required
              value={recipeId}
              onChange={(e) => setRecipeId(e.target.value)}
              className="h-9 rounded-md border border-border bg-background px-3 text-sm"
            >
              <option value="">Select Recipe...</option>
              {(recipes ?? []).map((r) => (
                <option key={r.id} value={r.id}>
                  {r.product.name} · {r.name}
                </option>
              ))}
            </select>

            <select
              value={tankId}
              onChange={(e) => setTankId(e.target.value)}
              className="h-9 rounded-md border border-border bg-background px-3 text-sm"
            >
              <option value="">Allocate from Tank (optional)...</option>
              {(tanks ?? []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.tankCode} ({Number(t.currentVolumeLiters)} L)
                </option>
              ))}
            </select>

            <input
              type="number"
              step="1"
              required
              value={plannedMilkL}
              onChange={(e) => setPlannedMilkL(e.target.value)}
              placeholder="Planned Milk (L)"
              className="h-9 rounded-md border border-border bg-background px-3 text-sm"
            />

            <Button type="submit" disabled={createBatch.isPending}>
              {createBatch.isPending ? "Starting..." : "Create Batch"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : isError ? (
        <ErrorState message={error instanceof Error ? error.message : "Error loading batches"} onRetry={() => refetch()} />
      ) : (
        <DataTable columns={columns} data={batches ?? []} searchPlaceholder="Search batch #, product..." />
      )}
    </div>
  );
}
