"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Database, Thermometer, Sparkles, ArrowLeftRight, Radio } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { useUIStore } from "@/stores/ui-store";

interface TankRow {
  id: string;
  tankCode: string;
  name: string;
  capacityLiters: string;
  currentVolumeLiters: string;
  currentTempC: string | null;
  milkType: string | null;
  status: string;
  lastCleanedAt: string | null;
}

export default function TanksPage() {
  const qc = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  const [sourceTankId, setSourceTankId] = useState("");
  const [targetTankId, setTargetTankId] = useState("");
  const [transferQty, setTransferQty] = useState("100");
  const [liveConnected, setLiveConnected] = useState(false);

  useEffect(() => {
    const es = new EventSource("/api/v1/realtime/events");
    es.addEventListener("connected", () => setLiveConnected(true));
    es.addEventListener("tank:temperature", () => {
      qc.invalidateQueries({ queryKey: ["tanks"] });
    });
    es.onerror = () => setLiveConnected(false);
    return () => es.close();
  }, [qc]);

  const simulateIotMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/v1/hardware/tanks/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "IoT simulation failed");
      return json.data;
    },
    onSuccess: () => {
      addToast({ title: "IoT tank temperatures updated", variant: "success" });
      qc.invalidateQueries({ queryKey: ["tanks"] });
    },
  });

  const { data: tanks, isLoading, isError, error, refetch } = useQuery<TankRow[]>({
    queryKey: ["tanks"],
    queryFn: async () => {
      const res = await fetch("/api/v1/tanks");
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed to load tanks");
      return json.data;
    },
  });

  const transferMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/v1/tanks/transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceTankId,
          targetTankId,
          quantityLiters: Number(transferQty),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Transfer failed");
      return json.data;
    },
    onSuccess: () => {
      addToast({ title: "Milk transferred between tanks", variant: "success" });
      qc.invalidateQueries({ queryKey: ["tanks"] });
    },
    onError: (err: Error) => {
      addToast({ title: "Transfer failed", description: err.message, variant: "destructive" });
    },
  });

  const cleanMutation = useMutation({
    mutationFn: async (tankId: string) => {
      const res = await fetch(`/api/v1/tanks/${tankId}/cleaning`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cipType: "Standard Alkali-Acid CIP" }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "CIP log failed");
      return json.data;
    },
    onSuccess: () => {
      addToast({ title: "CIP cleaning logged", variant: "success" });
      qc.invalidateQueries({ queryKey: ["tanks"] });
    },
  });

  if (isLoading) return <Skeleton className="h-72 w-full" />;
  if (isError) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : "Failed to load tanks"}
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Milk Tanks &amp; Silos</h1>
          <p className="text-xs text-muted-foreground">
            Monitor silo capacity, chilling temperatures, inter-tank transfers, and CIP cleaning schedules
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={liveConnected ? "default" : "neutral"}>
            <Radio className="mr-1 h-3 w-3" />
            {liveConnected ? "SSE Live" : "Connecting"}
          </Badge>
          <Button variant="outline" size="sm" onClick={() => simulateIotMutation.mutate()} disabled={simulateIotMutation.isPending}>
            <Thermometer className="h-3.5 w-3.5" />
            Simulate IoT Temp
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {(tanks ?? []).map((t) => {
          const cap = Number(t.capacityLiters);
          const vol = Number(t.currentVolumeLiters);
          const pct = cap > 0 ? Math.min(100, Math.round((vol / cap) * 100)) : 0;
          const temp = t.currentTempC ? Number(t.currentTempC) : null;
          const tempAlert = temp !== null && temp > 6.0;

          return (
            <Card key={t.id}>
              <CardHeader className="flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Database className="h-4 w-4 text-primary" />
                    {t.tankCode}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">{t.name}</p>
                </div>
                <Badge variant={t.status === "ACTIVE" ? "default" : "warning"}>{t.status}</Badge>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs tabular-nums">
                    <span>{vol.toLocaleString("en-IN")} L</span>
                    <span className="text-muted-foreground">
                      {pct}% of {cap.toLocaleString("en-IN")} L
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1">
                    <Thermometer className="h-3.5 w-3.5 text-primary" />
                    Temp: {temp !== null ? `${temp}°C` : "N/A"}
                  </span>
                  {tempAlert && <Badge variant="destructive">High Temp Alert</Badge>}
                  <span className="text-muted-foreground">{t.milkType ?? "MIXED"}</span>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  onClick={() => cleanMutation.mutate(t.id)}
                  disabled={cleanMutation.isPending}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Log CIP Cleaning
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 text-primary" />
            Transfer Milk Between Tanks
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              transferMutation.mutate();
            }}
            className="grid gap-3 sm:grid-cols-4"
          >
            <select
              required
              value={sourceTankId}
              onChange={(e) => setSourceTankId(e.target.value)}
              className="h-9 rounded-md border border-border bg-background px-3 text-sm"
            >
              <option value="">Source Tank...</option>
              {(tanks ?? []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.tankCode} ({Number(t.currentVolumeLiters)} L)
                </option>
              ))}
            </select>

            <select
              required
              value={targetTankId}
              onChange={(e) => setTargetTankId(e.target.value)}
              className="h-9 rounded-md border border-border bg-background px-3 text-sm"
            >
              <option value="">Target Tank...</option>
              {(tanks ?? []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.tankCode} (Cap {Number(t.capacityLiters)} L)
                </option>
              ))}
            </select>

            <input
              type="number"
              step="0.1"
              required
              value={transferQty}
              onChange={(e) => setTransferQty(e.target.value)}
              placeholder="Liters"
              className="h-9 rounded-md border border-border bg-background px-3 text-sm"
            />

            <Button type="submit" disabled={transferMutation.isPending}>
              {transferMutation.isPending ? "Transferring..." : "Execute Transfer"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
