"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Bluetooth, Droplets, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useUIStore } from "@/stores/ui-store";

interface CollectionRow {
  id: string;
  receiptNumber: string;
  collectionDate: string;
  shift: "MORNING" | "EVENING";
  sourceType: string;
  milkType: string;
  quantityLiters: string;
  fatPercent: string;
  snfPercent: string;
  ratePerLiter: string;
  totalAmount: string;
  approvalStatus: "PENDING" | "APPROVED" | "REJECTED" | "HOLD";
  farmer: { farmerCode: string; fullName: string } | null;
  collectionCenter: { code: string; name: string } | null;
}

export default function ProcurementPage() {
  const qc = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  const [shift, setShift] = useState<"MORNING" | "EVENING">("MORNING");
  const [sourceType, setSourceType] = useState<"DIRECT_FARMER" | "FARMER_VIA_CENTER" | "CENTER_AGGREGATE">("DIRECT_FARMER");
  const [milkType, setMilkType] = useState<"COW" | "BUFFALO" | "MIXED">("COW");
  const [farmerId, setFarmerId] = useState("");
  const [centerId, setCenterId] = useState("");
  const [quantityLiters, setQuantityLiters] = useState("50");
  const [fatPercent, setFatPercent] = useState("4.2");
  const [snfPercent, setSnfPercent] = useState("8.5");
  const [temperatureC, setTemperatureC] = useState("4.2");

  const [confirmTarget, setConfirmTarget] = useState<{ id: string; status: "APPROVED" | "REJECTED" } | null>(null);

  const { data: collections, isLoading, isError, error, refetch } = useQuery<CollectionRow[]>({
    queryKey: ["collections"],
    queryFn: async () => {
      const res = await fetch("/api/v1/procurement/collections");
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to load collections");
      return json.data;
    },
  });

  const { data: farmers } = useQuery<Array<{ id: string; farmerCode: string; fullName: string }>>({
    queryKey: ["farmers"],
    queryFn: async () => (await (await fetch("/api/v1/farmers")).json()).data ?? [],
  });

  const { data: centers } = useQuery<Array<{ id: string; code: string; name: string }>>({
    queryKey: ["collection-centers"],
    queryFn: async () => (await (await fetch("/api/v1/collection-centers")).json()).data ?? [],
  });

  const simulateMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/v1/hardware/analyzer/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ milkType }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Simulator failed");
      return json.data;
    },
    onSuccess: (reading) => {
      setFatPercent(String(reading.fatPercent));
      setSnfPercent(String(reading.snfPercent));
      setTemperatureC(String(reading.temperatureC));
      addToast({ title: "Bluetooth Analyzer Reading Imported", description: `FAT ${reading.fatPercent}% · SNF ${reading.snfPercent}%`, variant: "success" });
    },
  });

  const recordMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/v1/procurement/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          collectionDate: new Date().toISOString().slice(0, 10),
          shift,
          sourceType,
          farmerId: sourceType !== "CENTER_AGGREGATE" ? farmerId || undefined : undefined,
          collectionCenterId: sourceType !== "DIRECT_FARMER" ? centerId || undefined : undefined,
          milkType,
          quantityLiters: Number(quantityLiters),
          fatPercent: Number(fatPercent),
          snfPercent: Number(snfPercent),
          temperatureC: Number(temperatureC),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to record collection");
      return json.data;
    },
    onSuccess: (created) => {
      addToast({ title: "Milk Collection Recorded", description: `${created.receiptNumber} · ₹${created.totalAmount}`, variant: "success" });
      qc.invalidateQueries({ queryKey: ["collections"] });
    },
    onError: (err: Error) => {
      addToast({ title: "Collection Blocked", description: err.message, variant: "destructive" });
    },
  });

  const approveMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "APPROVED" | "REJECTED" }) => {
      const res = await fetch(`/api/v1/procurement/collections/${id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          rejectionReason: status === "REJECTED" ? "Failed raw milk QC threshold" : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to update approval");
      return json.data;
    },
    onSuccess: () => {
      addToast({ title: "Collection status updated", variant: "success" });
      qc.invalidateQueries({ queryKey: ["collections"] });
    },
    onError: (err: Error) => {
      addToast({ title: "Action failed", description: err.message, variant: "destructive" });
    },
  });

  const columns: ColumnDef<CollectionRow>[] = [
    { accessorKey: "receiptNumber", header: "Receipt" },
    {
      id: "source",
      header: "Source",
      cell: ({ row }) =>
        row.original.farmer?.fullName ?? row.original.collectionCenter?.name ?? row.original.sourceType,
    },
    { accessorKey: "shift", header: "Shift" },
    { accessorKey: "milkType", header: "Type" },
    {
      id: "qty",
      header: "Qty (L)",
      cell: ({ row }) => Number(row.original.quantityLiters).toFixed(2),
    },
    {
      id: "fatsnf",
      header: "FAT / SNF",
      cell: ({ row }) => `${row.original.fatPercent}% / ${row.original.snfPercent}%`,
    },
    {
      id: "amount",
      header: "Amount",
      cell: ({ row }) => `₹${Number(row.original.totalAmount).toLocaleString("en-IN")}`,
    },
    {
      id: "status",
      header: "QC Status",
      cell: ({ row }) => {
        const s = row.original.approvalStatus;
        return (
          <Badge variant={s === "APPROVED" ? "default" : s === "REJECTED" ? "destructive" : "warning"}>
            {s}
          </Badge>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) =>
        row.original.approvalStatus === "PENDING" ? (
          <div className="flex gap-1">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setConfirmTarget({ id: row.original.id, status: "APPROVED" })}
              title="Approve"
            >
              <Check className="h-3.5 w-3.5 text-primary" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setConfirmTarget({ id: row.original.id, status: "REJECTED" })}
              title="Reject"
            >
              <X className="h-3.5 w-3.5 text-destructive" />
            </Button>
          </div>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Milk Procurement</h1>
          <p className="text-xs text-muted-foreground">
            Record Morning/Evening milk collections with automatic rate calculation &amp; anti-double-counting protection
          </p>
        </div>
        <Button variant="outline" onClick={() => simulateMutation.mutate()} disabled={simulateMutation.isPending}>
          <Bluetooth className="h-4 w-4 text-primary" />
          {simulateMutation.isPending ? "Reading Analyzer..." : "Simulate Milk Analyzer"}
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Droplets className="h-4 w-4 text-primary" />
            Record Shift Collection
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              recordMutation.mutate();
            }}
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <select
              value={shift}
              onChange={(e) => setShift(e.target.value as "MORNING" | "EVENING")}
              className="h-9 rounded-md border border-border bg-background px-3 text-sm"
            >
              <option value="MORNING">Morning Shift</option>
              <option value="EVENING">Evening Shift</option>
            </select>

            <select
              value={sourceType}
              onChange={(e) => setSourceType(e.target.value as typeof sourceType)}
              className="h-9 rounded-md border border-border bg-background px-3 text-sm"
            >
              <option value="DIRECT_FARMER">Direct Farmer</option>
              <option value="FARMER_VIA_CENTER">Farmer via Center</option>
              <option value="CENTER_AGGREGATE">Center Aggregate</option>
            </select>

            <select
              value={milkType}
              onChange={(e) => setMilkType(e.target.value as typeof milkType)}
              className="h-9 rounded-md border border-border bg-background px-3 text-sm"
            >
              <option value="COW">Cow Milk</option>
              <option value="BUFFALO">Buffalo Milk</option>
              <option value="MIXED">Mixed Milk</option>
            </select>

            {sourceType !== "CENTER_AGGREGATE" && (
              <select
                required
                value={farmerId}
                onChange={(e) => setFarmerId(e.target.value)}
                className="h-9 rounded-md border border-border bg-background px-3 text-sm"
              >
                <option value="">Select Farmer...</option>
                {(farmers ?? []).map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.farmerCode} · {f.fullName}
                  </option>
                ))}
              </select>
            )}

            {sourceType !== "DIRECT_FARMER" && (
              <select
                required
                value={centerId}
                onChange={(e) => setCenterId(e.target.value)}
                className="h-9 rounded-md border border-border bg-background px-3 text-sm"
              >
                <option value="">Select Collection Center...</option>
                {(centers ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} · {c.name}
                  </option>
                ))}
              </select>
            )}

            <input
              type="number"
              step="0.01"
              required
              placeholder="Quantity (L)"
              value={quantityLiters}
              onChange={(e) => setQuantityLiters(e.target.value)}
              className="h-9 rounded-md border border-border bg-background px-3 text-sm"
            />
            <input
              type="number"
              step="0.01"
              required
              placeholder="FAT %"
              value={fatPercent}
              onChange={(e) => setFatPercent(e.target.value)}
              className="h-9 rounded-md border border-border bg-background px-3 text-sm"
            />
            <input
              type="number"
              step="0.01"
              required
              placeholder="SNF %"
              value={snfPercent}
              onChange={(e) => setSnfPercent(e.target.value)}
              className="h-9 rounded-md border border-border bg-background px-3 text-sm"
            />
            <input
              type="number"
              step="0.1"
              placeholder="Temp (°C)"
              value={temperatureC}
              onChange={(e) => setTemperatureC(e.target.value)}
              className="h-9 rounded-md border border-border bg-background px-3 text-sm"
            />

            <Button type="submit" disabled={recordMutation.isPending}>
              {recordMutation.isPending ? "Recording..." : "Record Collection"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : isError ? (
        <ErrorState message={error instanceof Error ? error.message : "Error loading collections"} onRetry={() => refetch()} />
      ) : (
        <DataTable columns={columns} data={collections ?? []} searchPlaceholder="Search receipt, farmer, center..." />
      )}

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        onOpenChange={(open) => !open && setConfirmTarget(null)}
        title={confirmTarget?.status === "APPROVED" ? "Approve Raw Milk?" : "Reject Raw Milk?"}
        description={
          confirmTarget?.status === "APPROVED"
            ? "Approving marks this milk collection as QC passed and eligible for tank allocation."
            : "Rejecting will permanently mark this milk lot as rejected in the audit log."
        }
        destructive={confirmTarget?.status === "REJECTED"}
        confirmLabel={confirmTarget?.status === "APPROVED" ? "Approve Milk" : "Reject Milk"}
        onConfirm={() => {
          if (confirmTarget) approveMutation.mutate(confirmTarget);
        }}
      />
    </div>
  );
}
