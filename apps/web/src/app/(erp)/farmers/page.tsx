"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { Badge } from "@/components/ui/badge";
import { useUIStore } from "@/stores/ui-store";

interface FarmerRow {
  id: string;
  farmerCode: string;
  fullName: string;
  phone: string;
  village: string;
  bankName: string | null;
  upiId: string | null;
  isActive: boolean;
  collectionCenter: { code: string; name: string } | null;
}

export default function FarmersPage() {
  const qc = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);
  const [showForm, setShowForm] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [village, setVillage] = useState("");
  const [bankName, setBankName] = useState("");
  const [upiId, setUpiId] = useState("");

  const { data, isLoading, isError, error, refetch } = useQuery<FarmerRow[]>({
    queryKey: ["farmers"],
    queryFn: async () => {
      const res = await fetch("/api/v1/farmers");
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to load farmers");
      return json.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/v1/farmers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, phone, village, bankName: bankName || undefined, upiId: upiId || undefined }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to register farmer");
      return json.data;
    },
    onSuccess: (created) => {
      addToast({ title: "Farmer registered", description: `${created.farmerCode} · ${created.fullName}`, variant: "success" });
      setShowForm(false);
      setFullName("");
      setPhone("");
      setVillage("");
      setBankName("");
      setUpiId("");
      qc.invalidateQueries({ queryKey: ["farmers"] });
    },
    onError: (err: Error) => {
      addToast({ title: "Registration failed", description: err.message, variant: "destructive" });
    },
  });

  const columns: ColumnDef<FarmerRow>[] = [
    { accessorKey: "farmerCode", header: "Farmer ID" },
    { accessorKey: "fullName", header: "Name" },
    { accessorKey: "phone", header: "Phone" },
    { accessorKey: "village", header: "Village" },
    {
      id: "center",
      header: "Collection Center",
      cell: ({ row }) => row.original.collectionCenter?.name ?? "Direct to Plant",
    },
    {
      id: "status",
      header: "Status",
      cell: ({ row }) => (
        <Badge variant={row.original.isActive ? "default" : "neutral"}>
          {row.original.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Farmer Directory</h1>
          <p className="text-xs text-muted-foreground">Register farmers, bank/UPI payout details, and center links</p>
        </div>
        <Button onClick={() => setShowForm((v) => !v)}>
          <UserPlus className="h-4 w-4" />
          Register Farmer
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>New Farmer Registration</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createMutation.mutate();
              }}
              className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
            >
              <input
                required
                placeholder="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-9 rounded-md border border-border bg-background px-3 text-sm"
              />
              <input
                required
                placeholder="Mobile Number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-9 rounded-md border border-border bg-background px-3 text-sm"
              />
              <input
                required
                placeholder="Village"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                className="h-9 rounded-md border border-border bg-background px-3 text-sm"
              />
              <input
                placeholder="Bank Name (optional)"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="h-9 rounded-md border border-border bg-background px-3 text-sm"
              />
              <input
                placeholder="UPI ID (optional)"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                className="h-9 rounded-md border border-border bg-background px-3 text-sm"
              />
              <div className="flex gap-2">
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Saving..." : "Save Farmer"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : isError ? (
        <ErrorState message={error instanceof Error ? error.message : "Error loading farmers"} onRetry={() => refetch()} />
      ) : (
        <DataTable columns={columns} data={data ?? []} searchPlaceholder="Search farmers by name, ID, village..." />
      )}
    </div>
  );
}
