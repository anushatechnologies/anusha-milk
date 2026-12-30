"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { Badge } from "@/components/ui/badge";
import { useUIStore } from "@/stores/ui-store";

interface CenterRow {
  id: string;
  code: string;
  name: string;
  village: string;
  phone: string;
  isActive: boolean;
  _count: { farmers: number; collections: number };
}

export default function CollectionCentersPage() {
  const qc = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [village, setVillage] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");

  const { data, isLoading, isError, error, refetch } = useQuery<CenterRow[]>({
    queryKey: ["collection-centers"],
    queryFn: async () => {
      const res = await fetch("/api/v1/collection-centers");
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to load centers");
      return json.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/v1/collection-centers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, village, address, phone }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to register center");
      return json.data;
    },
    onSuccess: (created) => {
      addToast({ title: "Collection Center registered", description: `${created.code} · ${created.name}`, variant: "success" });
      setShowForm(false);
      setName("");
      setVillage("");
      setAddress("");
      setPhone("");
      qc.invalidateQueries({ queryKey: ["collection-centers"] });
    },
    onError: (err: Error) => {
      addToast({ title: "Failed", description: err.message, variant: "destructive" });
    },
  });

  const columns: ColumnDef<CenterRow>[] = [
    { accessorKey: "code", header: "Center Code" },
    { accessorKey: "name", header: "Center Name" },
    { accessorKey: "village", header: "Village" },
    { accessorKey: "phone", header: "Phone" },
    { id: "farmers", header: "Farmers", cell: ({ row }) => row.original._count.farmers },
    { id: "collections", header: "Collections", cell: ({ row }) => row.original._count.collections },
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
          <h1 className="text-2xl font-semibold tracking-tight">Collection Centers</h1>
          <p className="text-xs text-muted-foreground">
            Manage village milk collection centers with anti-double-counting shift reconciliation
          </p>
        </div>
        <Button onClick={() => setShowForm((v) => !v)}>
          <Building2 className="h-4 w-4" />
          Add Collection Center
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>Register Collection Center</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createMutation.mutate();
              }}
              className="grid gap-3 sm:grid-cols-2"
            >
              <input
                required
                placeholder="Center Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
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
                required
                placeholder="Address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="h-9 rounded-md border border-border bg-background px-3 text-sm"
              />
              <input
                required
                placeholder="Contact Phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-9 rounded-md border border-border bg-background px-3 text-sm"
              />
              <div className="flex gap-2 sm:col-span-2">
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Saving..." : "Save Center"}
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
        <ErrorState message={error instanceof Error ? error.message : "Error loading centers"} onRetry={() => refetch()} />
      ) : (
        <DataTable columns={columns} data={data ?? []} searchPlaceholder="Search centers..." />
      )}
    </div>
  );
}
