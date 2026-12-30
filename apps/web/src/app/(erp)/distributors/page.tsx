"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { useUIStore } from "@/stores/ui-store";

interface DistributorRow {
  id: string;
  code: string;
  businessName: string;
  contactName: string;
  phone: string;
  gstNumber: string | null;
  creditLimit: string;
  outstandingBalance: string;
  _count: { retailers: number; orders: number };
}

export default function DistributorsPage() {
  const qc = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);
  const [showForm, setShowForm] = useState(false);
  const [businessName, setBusinessName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [gstNumber, setGstNumber] = useState("");
  const [address, setAddress] = useState("");
  const [creditLimit, setCreditLimit] = useState("200000");

  const { data, isLoading, isError, error, refetch } = useQuery<DistributorRow[]>({
    queryKey: ["distributors"],
    queryFn: async () => {
      const res = await fetch("/api/v1/distributors");
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to load distributors");
      return json.data;
    },
  });

  const createDist = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/v1/distributors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName,
          contactName,
          phone,
          gstNumber: gstNumber || undefined,
          address,
          creditLimit: Number(creditLimit),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed");
      return json.data;
    },
    onSuccess: (created) => {
      addToast({ title: "Distributor registered", description: created.code, variant: "success" });
      setShowForm(false);
      qc.invalidateQueries({ queryKey: ["distributors"] });
    },
  });

  const columns: ColumnDef<DistributorRow>[] = [
    { accessorKey: "code", header: "Code" },
    { accessorKey: "businessName", header: "Business Name" },
    { accessorKey: "contactName", header: "Contact" },
    { accessorKey: "phone", header: "Phone" },
    { id: "credit", header: "Credit Limit", cell: ({ row }) => `₹${Number(row.original.creditLimit).toLocaleString("en-IN")}` },
    { id: "outstanding", header: "Outstanding", cell: ({ row }) => `₹${Number(row.original.outstandingBalance).toLocaleString("en-IN")}` },
    { id: "retailers", header: "Retailers", cell: ({ row }) => row.original._count.retailers },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Distributors</h1>
          <p className="text-xs text-muted-foreground">GST profiles, credit limits, price lists, and outstanding ledgers</p>
        </div>
        <Button onClick={() => setShowForm((v) => !v)}>
          <Store className="h-4 w-4" />
          Add Distributor
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader><CardTitle>Register Distributor</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={(e) => { e.preventDefault(); createDist.mutate(); }} className="grid gap-3 sm:grid-cols-3">
              <input required placeholder="Business Name" value={businessName} onChange={(e) => setBusinessName(e.target.value)} className="h-9 rounded-md border border-border bg-background px-3 text-sm" />
              <input required placeholder="Contact Name" value={contactName} onChange={(e) => setContactName(e.target.value)} className="h-9 rounded-md border border-border bg-background px-3 text-sm" />
              <input required placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="h-9 rounded-md border border-border bg-background px-3 text-sm" />
              <input placeholder="GSTIN (optional)" value={gstNumber} onChange={(e) => setGstNumber(e.target.value)} className="h-9 rounded-md border border-border bg-background px-3 text-sm" />
              <input required placeholder="Address" value={address} onChange={(e) => setAddress(e.target.value)} className="h-9 rounded-md border border-border bg-background px-3 text-sm" />
              <input type="number" required placeholder="Credit Limit (₹)" value={creditLimit} onChange={(e) => setCreditLimit(e.target.value)} className="h-9 rounded-md border border-border bg-background px-3 text-sm" />
              <Button type="submit" disabled={createDist.isPending}>Save Distributor</Button>
            </form>
          </CardContent>
        </Card>
      )}

      {isLoading ? <Skeleton className="h-64 w-full" /> : isError ? <ErrorState message={error instanceof Error ? error.message : "Error"} onRetry={() => refetch()} /> : <DataTable columns={columns} data={data ?? []} searchPlaceholder="Search distributors..." />}
    </div>
  );
}
