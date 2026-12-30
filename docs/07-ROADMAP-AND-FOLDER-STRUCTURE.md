# DairyFlow AI — 12-Phase Roadmap & Monorepo Folder Structure

## 1. Monorepo Folder Structure

```text
dairyflow-ai/
├── apps/
│   ├── web/                          # Next.js 16 (Admin Web ERP + Unified /api/v1 Backend)
│   │   ├── prisma/
│   │   │   ├── schema.prisma         # Normalized PostgreSQL schema
│   │   │   ├── migrations/           # Versioned SQL migrations
│   │   │   └── seed.ts               # Dev-only realistic Indian dairy seed data
│   │   └── src/
│   │       ├── app/                  # App Router pages & /api/v1/* Route Handlers
│   │       ├── components/           # Design system, shadcn/ui, charts, data-tables
│   │       ├── lib/                  # Prisma client, Redis, Auth/JWT, S3, OpenAPI, logger
│   │       └── server/modules/       # Domain services (procurement, quality, tanks, etc.)
│   ├── staff-mobile/                 # React Native + Expo (Staff App)
│   └── distributor-mobile/           # React Native + Expo (Distributor App)
├── services/
│   └── ai-service/                   # Python FastAPI + LangGraph + Gemini + OCR
├── packages/
│   └── shared/                       # Shared Zod schemas, TypeScript types, constants
├── docs/                             # Architecture, ERD, API Spec, Design System
├── infra/
│   ├── nginx/                        # Reverse proxy & TLS config
│   └── scripts/                      # Backup & healthcheck scripts
├── .github/workflows/                # CI/CD pipelines
├── docker-compose.yml                # Local dev stack (Postgres, Redis, Web, AI)
├── package.json                      # pnpm workspace root
└── TODO.md                           # Live implementation tracker
```

## 2. 12-Phase Execution Roadmap

1. **Phase 1 — Architecture & Requirements Documentation**: System architecture, ERD, API spec, screen maps, design system, monorepo setup.
2. **Phase 2 — Database Schema & Migrations**: Complete normalized Prisma schema, PostgreSQL check constraints, indexes, and dev seed script.
3. **Phase 3 — Backend Foundation & Authentication**: JWT Access/Refresh + Auth.js, RBAC middleware, Zod validation, centralized error handling, OpenAPI/Swagger, Redis rate limiting & BullMQ setup.
4. **Phase 4 — Admin Web Design System & Dashboard**: Collapsible sidebar, top bar, `Cmd+K` search, dark mode, KPI dashboard with Recharts & live APIs.
5. **Phase 5 — Procurement, Centers, Tanks & Quality**: Farmers, Collection Centers (anti-double-counting), Milk Procurement + rate charts, Quality workflow, Milk Tanks & temperature logs.
6. **Phase 6 — Production, Packaging & FEFO Inventory**: Products & variants, Recipes, Batches, Yield/Wastage, Packaging, FEFO Inventory lots & alerts.
7. **Phase 7 — Sales, Dispatch & Finance**: Distributors, Retailers, Orders & FEFO reservation, Vehicles & Dispatch, GST Invoices (PDF), Payments, Farmer Payouts, P&L & Reports (PDF/Excel).
8. **Phase 8 — Staff Mobile Application**: Expo Router app with offline SQLite/AsyncStorage sync queue, idempotency keys, QR/Barcode & camera.
9. **Phase 9 — Distributor Mobile Application**: Expo Router app with live stock catalogue, credit limit check, order tracking, invoices & retailer management.
10. **Phase 10 — AI Intelligence Service**: FastAPI + LangGraph Dairy Assistant, Demand Forecasting, AI Production Planning (with human approval), Anomaly Detection, OCR.
11. **Phase 11 — Hardware & Notification Integrations**: Bluetooth analyzer adapter + simulator, IoT tank temp simulator, FCM, WhatsApp/Email adapters, SSE/WebSockets.
12. **Phase 12 — Testing, Security & DevOps**: Unit, integration, security & workflow tests; Dockerfiles; Nginx; GitHub Actions CI/CD; S3 backup scripts.
