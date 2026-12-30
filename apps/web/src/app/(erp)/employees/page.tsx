"use client";

import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { UserCheck } from "lucide-react";
import { DataTable } from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { Badge } from "@/components/ui/badge";

interface EmployeeRow {
  id: string;
  employeeCode: string;
  designation: string;
  isActive: boolean;
  user: { fullName: string; phone: string };
  department: { name: string };
}

export default function EmployeesPage() {
  const { data, isLoading, isError, error, refetch } = useQuery<EmployeeRow[]>({
    queryKey: ["employees"],
    queryFn: async () => {
      const res = await fetch("/api/v1/employees");
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to load employees");
      return json.data;
    },
  });

  const columns: ColumnDef<EmployeeRow>[] = [
    { accessorKey: "employeeCode", header: "Emp Code" },
    { id: "name", header: "Name", cell: ({ row }) => row.original.user.fullName },
    { id: "dept", header: "Department", cell: ({ row }) => row.original.department.name },
    { accessorKey: "designation", header: "Designation" },
    { id: "phone", header: "Phone", cell: ({ row }) => row.original.user.phone },
    { id: "status", header: "Status", cell: ({ row }) => <Badge variant={row.original.isActive ? "default" : "neutral"}>{row.original.isActive ? "Active" : "Inactive"}</Badge> },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <UserCheck className="h-5 w-5 text-primary" />
          Employee &amp; Shift Management
        </h1>
        <p className="text-xs text-muted-foreground">Plant operators, QC inspectors, drivers, and shift assignments</p>
      </div>
      {isLoading ? <Skeleton className="h-64 w-full" /> : isError ? <ErrorState message={error instanceof Error ? error.message : "Error"} onRetry={() => refetch()} /> : <DataTable columns={columns} data={data ?? []} searchPlaceholder="Search employees..." />}
    </div>
  );
}
