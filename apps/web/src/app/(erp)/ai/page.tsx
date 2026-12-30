"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Sparkles, Send, CheckCircle2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useUIStore } from "@/stores/ui-store";

interface AIPlanRow {
  id: string;
  planDate: string;
  recommendations: Record<string, number>;
  rationale: string;
  status: "DRAFT" | "APPROVED" | "REJECTED";
}

interface AIAnomalyRow {
  id: string;
  category: string;
  severity: string;
  title: string;
  description: string;
}

export default function AIIntelligencePage() {
  const qc = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Array<{ role: "user" | "assistant"; text: string }>>([]);

  const { data: plans } = useQuery<AIPlanRow[]>({
    queryKey: ["ai-plans"],
    queryFn: async () => (await (await fetch("/api/v1/ai/production-plans")).json()).data ?? [],
  });

  const { data: anomalies } = useQuery<AIAnomalyRow[]>({
    queryKey: ["ai-anomalies"],
    queryFn: async () => (await (await fetch("/api/v1/ai/anomalies")).json()).data ?? [],
  });

  const askAssistant = useMutation({
    mutationFn: async (q: string) => {
      const res = await fetch("/api/v1/ai/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Assistant error");
      return json.data as { answer: string };
    },
    onSuccess: (res, q) => {
      setMessages((prev) => [
        ...prev,
        { role: "user", text: q },
        { role: "assistant", text: res.answer },
      ]);
      setQuestion("");
    },
  });

  const generatePlan = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/v1/ai/production-plans", { method: "POST" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed");
      return json.data;
    },
    onSuccess: () => {
      addToast({ title: "AI Draft Production Plan generated", description: "Requires admin approval before release.", variant: "success" });
      qc.invalidateQueries({ queryKey: ["ai-plans"] });
    },
  });

  const approvePlan = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/v1/ai/production-plans/${id}/approve`, { method: "POST" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error?.message ?? "Failed");
      return json.data;
    },
    onSuccess: () => {
      addToast({ title: "AI Production Plan approved", variant: "success" });
      qc.invalidateQueries({ queryKey: ["ai-plans"] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <Sparkles className="h-5 w-5 text-primary" />
            AI Intelligence Center
          </h1>
          <p className="text-xs text-muted-foreground">
            Permission-aware Dairy Assistant, AI Production Planning (Human-in-the-loop), and Anomaly Detection
          </p>
        </div>
        <Button onClick={() => generatePlan.mutate()} disabled={generatePlan.isPending}>
          Generate Daily AI Production Plan
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>AI Dairy Assistant</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="h-56 space-y-2 overflow-y-auto rounded-md border border-border bg-background p-3 text-sm">
              {messages.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Ask about today&apos;s milk collection, tank stock, expiring FEFO batches, or distributor outstandings.
                </p>
              ) : (
                messages.map((m, idx) => (
                  <div
                    key={idx}
                    className={
                      m.role === "user"
                        ? "ml-auto max-w-[85%] rounded-md bg-primary/10 px-3 py-2 text-right text-xs"
                        : "max-w-[90%] rounded-md bg-muted px-3 py-2 text-xs"
                    }
                  >
                    {m.text}
                  </div>
                ))
              )}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (question.trim()) askAssistant.mutate(question);
              }}
              className="flex gap-2"
            >
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="e.g. How much milk did we collect today?"
                className="h-9 flex-1 rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-primary"
              />
              <Button type="submit" disabled={askAssistant.isPending}>
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>AI Production Plans (Human Approval Required)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(plans ?? []).length === 0 ? (
              <p className="text-xs text-muted-foreground">No AI production plans generated yet.</p>
            ) : (
              (plans ?? []).map((p) => (
                <div key={p.id} className="rounded-md border border-border p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">
                      {new Date(p.planDate).toISOString().slice(0, 10)}
                    </span>
                    <Badge variant={p.status === "APPROVED" ? "default" : "warning"}>
                      {p.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-muted-foreground">{p.rationale}</p>
                  <p className="mt-1 font-mono text-[11px]">
                    {JSON.stringify(p.recommendations)}
                  </p>
                  {p.status === "DRAFT" && (
                    <Button
                      size="sm"
                      className="mt-2"
                      onClick={() => approvePlan.mutate(p.id)}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve Plan
                    </Button>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-primary" />
            Operational Anomaly Feed
          </CardTitle>
        </CardHeader>
        <CardContent>
          {(anomalies ?? []).length === 0 ? (
            <p className="text-xs text-muted-foreground">No active operational anomalies detected.</p>
          ) : (
            <div className="divide-y divide-border text-sm">
              {(anomalies ?? []).map((a) => (
                <div key={a.id} className="flex items-center justify-between py-2">
                  <div>
                    <p className="font-medium">{a.title}</p>
                    <p className="text-xs text-muted-foreground">{a.description}</p>
                  </div>
                  <Badge variant={a.severity === "HIGH" ? "destructive" : "warning"}>
                    {a.severity}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
