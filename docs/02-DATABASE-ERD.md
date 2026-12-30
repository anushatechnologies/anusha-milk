# DairyFlow AI — Database Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    %% ==================== AUTH & STAFF ====================
    users ||--o{ user_roles : has
    roles ||--o{ user_roles : assigned_to
    roles ||--o{ role_permissions : grants
    permissions ||--o{ role_permissions : granted_by
    users ||--o| employees : profile
    departments ||--o{ employees : employs
    shifts ||--o{ employee_assignments : schedules
    employees ||--o{ employee_assignments : assigned

    %% ==================== PROCUREMENT & STORAGE ====================
    collection_centers ||--o{ farmers : registers
    collection_centers ||--o| users : managed_by
    farmers ||--o{ milk_collections : supplies
    collection_centers ||--o{ milk_collections : aggregates
    milk_collections ||--o| milk_tests : tested_by
    milk_collections ||--o{ milk_lot_allocations : allocated_to
    milk_tanks ||--o{ milk_lot_allocations : receives
    milk_tanks ||--o{ tank_movements : source_or_target
    milk_tanks ||--o{ tank_temperature_logs : monitored_by

    %% ==================== QUALITY ====================
    quality_checks ||--o{ quality_results : records
    quality_parameters ||--o{ quality_results : defines

    %% ==================== PRODUCTION & PACKAGING ====================
    products ||--o{ product_variants : has
    products ||--o{ recipes : defined_by
    recipes ||--o{ recipe_items : requires
    production_batches ||--o{ batch_inputs : consumes
    production_batches ||--o{ batch_outputs : produces
    production_batches ||--o{ process_logs : logs
    production_batches ||--o{ batch_qc : verified_by
    milk_tanks ||--o{ batch_inputs : supplies_raw_milk

    %% ==================== INVENTORY (FEFO) ====================
    inventory_locations ||--o{ inventory_lots : stores
    product_variants ||--o{ inventory_lots : stocked_as
    inventory_lots ||--o{ stock_transactions : tracks
    inventory_lots ||--o{ stock_adjustments : adjusted_by

    %% ==================== SALES & DISPATCH ====================
    distributors ||--o| users : login_account
    distributors ||--o{ retailers : manages
    distributors ||--o{ distributor_price_lists : has_pricing
    product_variants ||--o{ distributor_price_lists : priced_in
    distributors ||--o{ sales_orders : places
    sales_orders ||--o{ sales_order_items : contains
    product_variants ||--o{ sales_order_items : ordered_as
    vehicles ||--o{ dispatches : carries
    employees ||--o{ dispatches : drives
    dispatches ||--o{ dispatch_items : ships
    sales_order_items ||--o{ dispatch_items : fulfills
    dispatches ||--o| delivery_confirmations : confirmed_by

    %% ==================== FINANCE ====================
    distributors ||--o{ invoices : billed_to
    sales_orders ||--o{ invoices : generates
    invoices ||--o{ invoice_items : line_items
    distributors ||--o{ payments : pays
    payments ||--o{ payment_allocations : allocated_to
    invoices ||--o{ payment_allocations : settled_by
    farmers ||--o{ farmer_payments : paid_to
    collection_centers ||--o{ farmer_payments : settled_via
```

## Core Domain Relationships Summary

| Domain | Core Tables | Key Integrity Rules |
|---|---|---|
| **Auth & RBAC** | `users`, `roles`, `permissions`, `user_roles`, `role_permissions` | Least-privilege RBAC; unique email/phone; soft-disable via `is_active` |
| **Staff** | `employees`, `departments`, `shifts`, `employee_assignments` | Shift-based work allocation & attendance tracking |
| **Procurement** | `farmers`, `collection_centers`, `milk_collections`, `milk_tests`, `milk_rate_charts`, `milk_lot_allocations` | Unique `client_request_id` for offline sync; anti-double-counting check between center aggregate & farmer entries |
| **Storage** | `milk_tanks`, `tank_movements`, `tank_temperature_logs` | Capacity check (`current_volume <= capacity_liters`); temperature threshold alerts |
| **Quality** | `quality_checks`, `quality_parameters`, `quality_results` | Mandatory QC approval before milk release or batch release |
| **Production** | `products`, `product_variants`, `recipes`, `recipe_items`, `production_batches`, `batch_inputs`, `batch_outputs`, `process_logs`, `batch_qc` | Milk → Milk / Curd / Paneer yield & wastage calculation |
| **Inventory** | `inventory_locations`, `inventory_lots`, `stock_transactions`, `stock_adjustments` | FEFO (`ORDER BY expiry_date ASC`), optimistic locking (`version`), non-negative stock constraint |
| **Sales & Dispatch** | `distributors`, `retailers`, `distributor_price_lists`, `sales_orders`, `sales_order_items`, `vehicles`, `dispatches`, `dispatch_items`, `delivery_confirmations` | Credit limit enforcement; partial fulfillment; batch-scanned dispatch |
| **Finance** | `invoices`, `invoice_items`, `payments`, `payment_allocations`, `farmer_payments`, `expenses`, `financial_ledger` | Double-entry style `financial_ledger`; `NUMERIC(14,2)` for all money |
| **System & AI** | `notifications`, `audit_logs`, `plant_settings`, `ai_insights`, `ai_forecasts`, `ai_production_plans`, `ai_ocr_documents` | Immutable audit trail; human-in-the-loop approval for all AI plans & OCR |
