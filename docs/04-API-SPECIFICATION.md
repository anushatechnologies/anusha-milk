# DairyFlow AI — REST API Specification (v1)

Base URL: `/api/v1`  
Format: `application/json` | Auth: `Authorization: Bearer <access_token>` (Mobile/API) or HTTP-only Session Cookie (Web)  
OpenAPI Docs: `/api/v1/docs` (Swagger UI) & `/api/v1/openapi.json`

---

## 1. Standard Response & Error Envelope

```json
{
  "success": true,
  "data": {},
  "meta": { "page": 1, "limit": 20, "total": 120 },
  "requestId": "req_01J..."
}
```

Error format:
```json
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_STOCK",
    "message": "Available FEFO stock is less than requested quantity.",
    "details": []
  },
  "requestId": "req_01J..."
}
```

## 2. Endpoint Matrix

### Authentication & Profile
| Method | Endpoint | Purpose | Auth / Role |
|---|---|---|---|
| `POST` | `/auth/login` | Login (Web & Mobile) → Access + Refresh JWT | Public |
| `POST` | `/auth/refresh` | Rotate refresh token | Public (Refresh Token) |
| `POST` | `/auth/logout` | Revoke refresh token family | Authenticated |
| `GET` | `/auth/me` | Current user, roles, permissions, linked entity | Authenticated |

### Dashboard & Reports
| Method | Endpoint | Purpose | Permission |
|---|---|---|---|
| `GET` | `/dashboard/summary` | KPIs (collection, production, sales, expiry, alerts) | `dashboard:read` |
| `GET` | `/reports/:type` | Procurement, FAT/SNF, yield, wastage, expiry, P&L | `reports:read` |
| `POST` | `/reports/:type/export` | Queue PDF / Excel export job (BullMQ → S3 URL) | `reports:export` |

### Farmers & Collection Centers
| Method | Endpoint | Purpose | Permission |
|---|---|---|---|
| `GET/POST` | `/farmers` | List / Register farmer with auto Farmer ID | `farmers:read/write` |
| `GET/PATCH` | `/farmers/:id` | Farmer profile, ledger & payment statement | `farmers:read/write` |
| `GET/POST` | `/collection-centers` | List / Register collection center | `centers:read/write` |
| `GET` | `/collection-centers/:id/summary` | Shift-wise collection & anti-double-counting status | `centers:read` |

### Milk Procurement & Quality
| Method | Endpoint | Purpose | Permission |
|---|---|---|---|
| `GET/POST` | `/procurement/collections` | List / Record collection (supports `clientRequestId`) | `procurement:read/create` |
| `POST` | `/procurement/collections/sync` | Batch offline sync from Staff Mobile | `procurement:create` |
| `POST` | `/procurement/collections/:id/approve` | Approve or Reject/Hold raw milk | `quality:approve` |
| `GET/POST` | `/quality/checks` | Record FAT, SNF, Acidity, Temp, Density, Adulteration | `quality:create` |
| `GET` | `/rate-charts` | Active cow/buffalo FAT-SNF rate matrix | `procurement:read` |

### Milk Tanks
| Method | Endpoint | Purpose | Permission |
|---|---|---|---|
| `GET` | `/tanks` | Tank levels, temperatures, status | `tanks:read` |
| `POST` | `/tanks/allocate` | Allocate approved milk collection to tank | `tanks:write` |
| `POST` | `/tanks/transfer` | Transfer milk between tanks | `tanks:write` |
| `POST` | `/tanks/:id/temperature` | Log IoT / manual tank temperature | `tanks:write` |
| `POST` | `/tanks/:id/cleaning` | Log CIP / tank cleaning cycle | `tanks:write` |

### Production & Packaging
| Method | Endpoint | Purpose | Permission |
|---|---|---|---|
| `GET/POST` | `/products` | Products (Milk, Curd, Paneer) & configurable variants | `production:read/write` |
| `GET/POST` | `/recipes` | Recipes & BOM ingredients | `production:read/write` |
| `GET/POST` | `/production/batches` | List / Create production batch | `production:read/create` |
| `POST` | `/production/batches/:id/logs` | Record process readings (temp, pH, time) | `production:write` |
| `POST` | `/production/batches/:id/complete` | Complete batch, compute yield & wastage | `production:write` |
| `POST` | `/production/batches/:id/approve` | QC & Admin release to finished inventory | `production:approve` |
| `POST` | `/packaging/logs` | Record variant packaging & damaged units | `packaging:write` |

### Inventory (FEFO)
| Method | Endpoint | Purpose | Permission |
|---|---|---|---|
| `GET` | `/inventory/lots` | Lot-wise & FEFO-sorted stock | `inventory:read` |
| `GET` | `/inventory/alerts` | Low stock & near-expiry alerts | `inventory:read` |
| `POST` | `/inventory/adjustments` | Audited stock adjustment | `inventory:adjust` |
| `POST` | `/inventory/transfers` | Inter-location stock transfer | `inventory:write` |

### Distributors, Retailers & Sales Orders
| Method | Endpoint | Purpose | Permission |
|---|---|---|---|
| `GET/POST` | `/distributors` | Distributor CRUD, GST, credit limit, price list | `distributors:read/write` |
| `GET/POST` | `/retailers` | Retailers linked to distributor | `retailers:read/write` |
| `GET` | `/catalogue` | Distributor-specific pricing & live available stock | `orders:read` |
| `GET/POST` | `/orders` | List / Place sales order (scoped for distributor role) | `orders:read/create` |
| `POST` | `/orders/:id/approve` | Approve order & reserve FEFO lots | `orders:approve` |
| `POST` | `/orders/:id/returns` | Record sales return | `orders:return` |

### Dispatch & Logistics
| Method | Endpoint | Purpose | Permission |
|---|---|---|---|
| `GET/POST` | `/vehicles` | Plant delivery vehicles | `dispatch:read/write` |
| `GET/POST` | `/dispatches` | Create dispatch plan & picking list | `dispatch:read/write` |
| `POST` | `/dispatches/:id/scan` | QR/Barcode batch scan verification | `dispatch:write` |
| `POST` | `/dispatches/:id/deliver` | Delivery confirmation, shortage & return capture | `dispatch:deliver` |

### Finance & Accounting
| Method | Endpoint | Purpose | Permission |
|---|---|---|---|
| `GET/POST` | `/invoices` | Generate & list GST invoices (PDF download) | `finance:read/write` |
| `GET/POST` | `/payments` | Record distributor payment & allocate to invoices | `finance:post_payment` |
| `GET/POST` | `/farmer-payments` | Farmer/Center payout settlement | `finance:post_payment` |
| `GET/POST` | `/expenses` | Plant operational expenses | `finance:write` |
| `GET` | `/finance/ledger` | Financial ledger & P&L summary | `finance:read` |

### Employees, Notifications & Hardware
| Method | Endpoint | Purpose | Permission |
|---|---|---|---|
| `GET/POST` | `/employees` | Employee profiles, shifts, assignments | `employees:read/write` |
| `GET` | `/notifications` | User notifications & unread count | Authenticated |
| `POST` | `/hardware/analyzer/simulate` | Simulate Bluetooth milk analyzer reading | `procurement:create` |

### AI Intelligence Proxy (Next.js → FastAPI)
| Method | Endpoint | Purpose | Permission |
|---|---|---|---|
| `POST` | `/ai/assistant/chat` | Permission-aware Dairy Assistant | `ai:assistant` |
| `GET` | `/ai/forecasts` | Demand forecasts (Milk, Curd, Paneer, Distributor) | `ai:forecast` |
| `POST` | `/ai/production-plans/generate` | Generate AI daily production plan (Draft) | `ai:plan` |
| `POST` | `/ai/production-plans/:id/approve` | Human approval of AI production plan | `production:approve` |
| `GET` | `/ai/anomalies` | Yield, wastage, quality & payment anomalies | `ai:anomalies` |
| `POST` | `/ai/ocr/parse` | Upload & OCR invoice/receipt (pending verification) | `ai:ocr` |
