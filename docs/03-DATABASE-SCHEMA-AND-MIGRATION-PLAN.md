# DairyFlow AI — Database Schema & Migration Plan

## 1. Migration Tooling & Strategy

- **ORM & Migration Engine**: **Prisma Migrate** (`prisma/schema.prisma` → `prisma/migrations/<timestamp>_<name>/migration.sql`).
- **PostgreSQL Version**: PostgreSQL 16+ (AWS RDS PostgreSQL in staging/production, `postgres:16-alpine` in Docker dev).
- **Numeric Precision**:
  - Money / Currency (INR): `NUMERIC(14, 2)` (`Decimal @db.Decimal(14, 2)`)
  - Milk / Liquid / Weight Quantities: `NUMERIC(12, 3)` (`Decimal @db.Decimal(12, 3)`)
  - FAT / SNF / Percentages: `NUMERIC(5, 2)` (`Decimal @db.Decimal(5, 2)`)
  - Temperatures (°C): `NUMERIC(5, 2)`
- **Standard Columns**:
  - `id`: `UUID` (`@id @default(uuid())`)
  - `created_at`: `TIMESTAMPTZ` (`@default(now())`)
  - `updated_at`: `TIMESTAMPTZ` (`@updatedAt`)
  - `deleted_at`: `TIMESTAMPTZ?` (only on master records where soft-deletion is appropriate: `farmers`, `collection_centers`, `distributors`, `retailers`, `products`, `product_variants`, `employees`)
  - `version`: `Int @default(1)` on concurrency-sensitive tables (`milk_tanks`, `inventory_lots`, `sales_orders`, `invoices`, `distributors`) for **optimistic locking**.

## 2. Complete Table Inventory (Normalized)

### Authentication & RBAC
- `users`, `roles`, `permissions`, `user_roles`, `role_permissions`, `refresh_tokens`

### Staff & Operations
- `departments`, `employees`, `shifts`, `employee_assignments`, `employee_attendance`

### Procurement & Milk Storage
- `collection_centers`, `farmers`, `milk_rate_charts`, `milk_collections`, `milk_tests`, `milk_lot_allocations`
- `milk_tanks`, `tank_movements`, `tank_temperature_logs`, `tank_cleaning_logs`

### Quality Management
- `quality_parameters`, `quality_checks`, `quality_results`

### Production & Packaging
- `products`, `product_variants`, `recipes`, `recipe_items`, `production_batches`, `batch_inputs`, `batch_outputs`, `process_logs`, `batch_qc`, `packaging_materials`, `packaging_logs`

### Inventory (FEFO)
- `inventory_locations`, `inventory_lots`, `stock_transactions`, `stock_adjustments`

### Sales, Retailers & Dispatch
- `distributors`, `retailers`, `distributor_price_lists`, `sales_orders`, `sales_order_items`
- `vehicles`, `dispatches`, `dispatch_items`, `delivery_confirmations`, `sales_returns`, `sales_return_items`

### Finance & Accounting
- `invoices`, `invoice_items`, `payments`, `payment_allocations`, `farmer_payments`, `expenses`, `financial_ledger`

### System & AI
- `notifications`, `audit_logs`, `plant_settings`
- `ai_forecasts`, `ai_production_plans`, `ai_anomalies`, `ai_insights`, `ai_ocr_documents`

## 3. Critical Database Constraints & Transaction Patterns

1. **PostgreSQL Check Constraints** (applied in SQL migration alongside Prisma):
   - `milk_tanks`: `CHECK (current_volume_liters >= 0 AND current_volume_liters <= capacity_liters)`
   - `inventory_lots`: `CHECK (quantity_available >= 0 AND quantity_reserved >= 0)`
   - `milk_collections`: `CHECK (quantity_liters > 0)`
   - `sales_order_items`: `CHECK (ordered_qty > 0 AND fulfilled_qty >= 0 AND fulfilled_qty <= ordered_qty)`
2. **Anti-Double-Counting Constraint**:
   - Partial unique / service-level guard: if a `collection_center` has `CENTER_AGGREGATE` for `(collection_center_id, collection_date, shift)`, no `FARMER_VIA_CENTER` rows are permitted for that same key without explicit reconciliation.
3. **Offline Sync Idempotency**:
   - `milk_collections.client_request_id`, `quality_checks.client_request_id`, and `delivery_confirmations.client_request_id` have `UNIQUE` indexes.
4. **Migration Plan**:
   - `0001_init_core_schema`: All normalized tables, FKs, indexes, and PostgreSQL `CHECK` constraints.
   - `0002_views_and_ai_readonly`: Read-only reporting views for FastAPI AI service.
   - `prisma/seed.ts`: Strictly gated by `NODE_ENV !== 'production'` (`ALLOW_DEV_SEED=true`), seeding RBAC roles, permissions, 2 collection centers, 10 farmers, 4 milk tanks, rate charts, Milk/Curd/Paneer products & variants, 3 distributors, 6 retailers, and sample historical batches/orders.
