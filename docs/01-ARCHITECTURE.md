# DairyFlow AI — Complete System Architecture

> **Platform**: DairyFlow AI – Advanced Dairy Plant Management ERP  
> **Target Plant**: Central Indian Milk Processing Plant (1,000–5,000 L/day; Milk, Curd, Paneer; Morning & Evening shifts; Direct Farmers & Collection Centers; Plant → Distributors → Retailers)

---

## 1. Architectural Overview & Style

DairyFlow AI uses a **Modular Monolith** architecture centered on **Next.js (App Router + TypeScript)** for both the Admin Web ERP and the unified REST API backend, paired with a dedicated **Python FastAPI AI Intelligence Service**.

```mermaid
flowchart TB
    subgraph Clients["Client Applications"]
        Web["Admin Web ERP<br/>(Next.js + React + Tailwind + shadcn/ui)"]
        StaffApp["Staff Mobile App<br/>(React Native + Expo + NativeWind)"]
        DistApp["Distributor Mobile App<br/>(React Native + Expo + NativeWind)"]
    end

    subgraph Edge["Edge & Reverse Proxy"]
        Nginx["Nginx Reverse Proxy / TLS / Rate Limiting"]
    end

    subgraph Core["Unified Backend (Next.js Modular Monolith)"]
        API["Next.js Route Handlers (/api/v1/*)<br/>Zod Validation · OpenAPI 3.1 · RBAC"]
        Auth["Auth.js / JWT (Access + Refresh)<br/>Argon2id/BCrypt · Device Session"]
        Domain["Domain Services (Prisma Transactions)<br/>Procurement · Quality · Tanks · Production<br/>Packaging · Inventory (FEFO) · Sales · Dispatch · Finance"]
        Worker["BullMQ Background Workers<br/>PDF Invoices · Excel Reports · FCM Push<br/>WhatsApp/Email · Scheduled Alerts"]
    end

    subgraph AI["AI Intelligence Service (Python FastAPI)"]
        FastAPI["FastAPI + LangGraph / LangChain"]
        LLM["Configurable LLM Provider (Gemini API)"]
        OCR["Document OCR Pipeline"]
        Forecast["Demand Forecasting & Anomaly Detection"]
    end

    subgraph Data["Data & Storage Layer"]
        PG[("PostgreSQL 16<br/>(AWS RDS / Docker)<br/>Prisma ORM")]
        Redis[("Redis 7<br/>Cache · BullMQ · Rate Limits")]
        S3[("AWS S3<br/>Receipts · QC Certs · Invoices · OCR Docs")]
    end

    Web --> Nginx
    StaffApp --> Nginx
    DistApp --> Nginx
    Nginx --> API
    API --> Auth
    API --> Domain
    Domain --> PG
    Domain --> Redis
    Domain --> S3
    API <-->|"Internal HMAC / Service JWT"| FastAPI
    FastAPI -->|"Read-Only Scoped Queries"| PG
    FastAPI --> LLM
    FastAPI --> OCR
    FastAPI --> Forecast
    Worker --> Redis
    Worker --> PG
    Worker --> S3
```

### Key Architectural Decisions

1. **Unified Next.js Backend for Web & Mobile (`ADR-001`)**
   - Both the **Staff Mobile App** and **Distributor Mobile App** connect to the **same Next.js Route Handlers (`/api/v1/*`)** as the Admin Web ERP.
   - Eliminates duplicate business logic, ensures single source of truth for FEFO inventory, credit limits, and milk rate calculations, and simplifies deployment.
   - Web uses HTTP-only secure cookies / Auth.js session + CSRF protection; Mobile apps use short-lived JWT Access Tokens (15m) + Rotating Refresh Tokens (30d) stored in `expo-secure-store`.

2. **Modular Monolith over Microservices (`ADR-002`)**
   - All core ERP modules live inside `apps/web/src/server/modules/*` with strict module boundaries (Controller/Route → Service → Repository/Prisma).
   - ACID transactions via `prisma.$transaction` guarantee consistency across procurement → tank allocation → production → FEFO inventory → invoicing → financial ledger.

3. **Isolated Python FastAPI AI Service (`ADR-003`)**
   - AI workloads (LangGraph conversational assistant, demand forecasting, anomaly detection, OCR document parsing) run in `services/ai-service` (Python 3.12+ / FastAPI).
   - Communicates with the Next.js backend via signed service-to-service JWTs and reads only permission-scoped views.
   - **Safety Guardrail**: AI never auto-approves milk quality, releases production batches, posts payments, or mutates financial ledgers. All AI plans and OCR extractions require explicit human approval.

4. **Anti-Double-Counting Procurement Rule (`ADR-004`)**
   - Milk can arrive from a **Direct Farmer** or via a **Collection Center**.
   - When a Collection Center records **farmer-level collections**, the center's daily aggregate is **computed** from those farmer-level entries (`source_type = 'FARMER_VIA_CENTER'`).
   - If a center submits an **aggregate-only entry** (`source_type = 'CENTER_AGGREGATE'`), the system blocks overlapping farmer-level entries for the same `(collection_center_id, collection_date, shift)` unless reconciled, preventing double counting in tank stock and payable ledgers.

5. **FEFO Inventory & Optimistic Locking (`ADR-005`)**
   - Finished goods (Milk, Curd, Paneer variants) and ingredients are tracked in `inventory_lots` with `expiry_date`, `available_qty`, and `version` (optimistic locking).
   - Order reservation and dispatch picking automatically allocate from the earliest-expiring non-expired lot (**FEFO — First Expired, First Out**).

6. **Offline-First Staff Mobile Sync (`ADR-006`)**
   - Staff mobile collection, quality testing, and delivery confirmation support offline queuing with client-generated UUID **idempotency keys** (`client_request_id`).
   - The Next.js backend enforces a unique constraint on `client_request_id` to guarantee zero duplicate submissions during flaky rural network sync.

7. **Hardware & IoT Modularity (`ADR-007`)**
   - Milk analyzer (Bluetooth SPP/BLE), QR/Barcode scanner, and IoT tank temperature sensors are abstracted behind adapter interfaces with a built-in **Simulation Mode** for development and staging.

---

## 2. Security Architecture

- **Authentication**: Argon2id / BCrypt password hashing; JWT Access + Refresh tokens with token family rotation and revocation in Redis.
- **Authorization (RBAC)**: Fine-grained permissions (`module:action`, e.g., `procurement:create`, `quality:approve`, `finance:post_payment`, `ai:query_financials`).
- **Tenant / Scope Isolation**: Distributors are strictly scoped by `distributor_id` from their verified JWT claim—never from request query/body parameters.
- **Rate Limiting**: Redis-backed sliding window rate limiting per IP and per user on `/api/v1/auth/*` and `/api/v1/ai/*`.
- **Audit Logging**: Immutable `audit_logs` table recording actor, role, entity, before/after diff, IP, and timestamp for all sensitive mutations.
- **AI Privacy**: Passwords, bank account numbers, tokens, and raw payment credentials are stripped before any prompt reaches an external LLM.

---

## 3. Infrastructure & Deployment Topology

| Environment | Purpose | Hosting |
|---|---|---|
| **Development** | Local dev with seeded sample data & hardware simulators | Docker Compose (Postgres 16, Redis 7, Next.js, FastAPI) |
| **Staging** | Pre-production integration, CI verification, UAT | AWS EC2 + RDS PostgreSQL + ElastiCache/Redis + S3 |
| **Production** | Live plant operations (strictly no seed/fake data) | AWS EC2 (Nginx + Docker) + AWS RDS Multi-AZ + S3 + Automated Daily `pg_dump` to S3 |
