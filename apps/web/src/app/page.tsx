import Link from "next/link";
import { Droplets, ShieldCheck, Activity, Boxes, Truck, Sparkles } from "lucide-react";

const modules = [
  { title: "Procurement & Centers", desc: "Shift-wise farmer & center milk collection with anti-double-counting", icon: Droplets },
  { title: "Quality & Tanks", desc: "FAT/SNF, adulteration testing, silo capacity & temperature logs", icon: ShieldCheck },
  { title: "Production & Packaging", desc: "Milk, Curd & Paneer batches, yield tracking, variant packaging", icon: Activity },
  { title: "FEFO Inventory", desc: "Lot-wise stock, expiry alerts, and transaction-safe allocations", icon: Boxes },
  { title: "Sales & Dispatch", desc: "Distributor credit limits, GST invoices, vehicle batch scanning", icon: Truck },
  { title: "AI Intelligence", desc: "Permission-aware assistant, demand forecasting & OCR verification", icon: Sparkles },
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="flex flex-col gap-4 border-b border-border pb-10">
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-primary">
            DairyFlow AI · Phase 1 & 2 Foundation Ready
          </span>
          <h1 className="text-4xl font-semibold tracking-tight">
            Advanced Dairy Plant Management ERP
          </h1>
          <p className="max-w-2xl text-base text-muted-foreground">
            Unified Next.js ERP &amp; REST API platform powering the Admin Web Console, Staff Mobile App,
            Distributor Mobile App, and Python FastAPI AI Intelligence Service.
          </p>
          <div className="mt-2 flex flex-wrap gap-3">
            <Link
              href="/api/v1/health"
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition hover:opacity-90"
            >
              API Health Check
            </Link>
            <Link
              href="/api/v1/openapi.json"
              className="rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted"
            >
              OpenAPI 3.1 Spec
            </Link>
          </div>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((m) => {
            const Icon = m.icon;
            return (
              <div
                key={m.title}
                className="rounded-lg border border-border bg-card p-5 shadow-sm transition hover:border-primary/40"
              >
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-md bg-muted text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-base font-semibold">{m.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{m.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}
