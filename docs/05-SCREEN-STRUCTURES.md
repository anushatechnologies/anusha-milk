# DairyFlow AI — Application Screen Structures

---

## 1. Admin Web Application (Next.js App Router)

Shell Layout: **Collapsible Sidebar + Sticky Top Bar (Global Search `Cmd+K`, Date Range Filter, Notification Center, Theme Toggle, User Profile Menu) + Breadcrumbs**.

| Route | Module | Key Screens & Sub-Views |
|---|---|---|
| `/login` | Auth | Secure sign-in, plant status badge, forgot password |
| `/dashboard` | **A. Dashboard** | KPI cards (Collected Today, Approved/Rejected, Morning vs Evening, Production, Sales, Revenue, Expenses, Yield, Wastage, Outstanding), interactive Recharts, Expiry Alerts, Pending Approvals |
| `/farmers` | **B. Farmers** | Farmer directory, Registration modal, `/farmers/[id]` (Profile, Bank/UPI, FAT/SNF history, Ledger, Payment statements) |
| `/centers` | **C. Collection Centers** | Center list, Manager & login setup, `/centers/[id]` (Morning/Evening breakdown, Farmer-level vs Aggregate reconciliation) |
| `/procurement` | **D. Milk Procurement** | Shift collection entry, Bluetooth Analyzer Simulator, Auto Rate Calculator, Collection Receipts, Hold/Rejection queue |
| `/quality` | **E. Quality Management** | Raw milk & batch testing (FAT, SNF, Acidity, Temp, Density, Adulteration), Approval workflow, QC Certificates, Audit logs |
| `/tanks` | **F. Milk Tanks** | Live tank capacity gauges, Temperature monitoring & alerts, Milk lot allocation, Tank transfers, CIP cleaning schedule |
| `/production` | **G. Production** | Production planning (with AI suggestions), Recipes & BOM, Batch creation & operator assignment, Process logs, Yield & wastage, Batch approval |
| `/packaging` | **H. Packaging** | Configurable Product Variants (500ml/1L/5L Milk; 200g/500g/1kg Curd & Paneer), Packaging material stock, Batch/Expiry generation, Damaged packaging |
| `/inventory` | **I. Inventory (FEFO)** | Raw milk, Ingredients, Packaging, WIP, Finished goods; FEFO lot table; Expiry & Low-stock alerts; Adjustments & Transfers; Valuation |
| `/distributors` | **J. Distributors** | Distributor directory, GST & Credit limits, Custom Price Lists, Payment terms, `/distributors/[id]` Ledger & Order history |
| `/retailers` | **K. Retailers** | Retailers linked to distributors, Shop details, Route mapping, Secondary sales overview |
| `/orders` | **L. Sales & Orders** | Order queue, Order approval & FEFO stock reservation, Partial fulfillment, Discounts & GST, Sales returns |
| `/dispatch` | **M. Dispatch** | Vehicles & Drivers, Picking lists, QR/Barcode batch scanning, Delivery confirmation, Shortages & returns |
| `/finance` | **N. Finance** | Farmer payouts, Distributor payments & invoice allocation, Expenses, GST Invoices (PDF), Financial Ledger, Revenue & P&L |
| `/employees` | **O. Employees** | Profiles, Departments, Role assignment, Attendance, Shifts, Work allocation, Activity logs |
| `/reports` | **P. Reports** | 12 report types (Procurement, Farmer, Center, FAT/SNF, Production, Yield, Wastage, Inventory, Expiry, Sales, Distributor, Financial) + PDF/Excel export |
| `/ai` | **AI Intelligence** | Dairy Assistant Chat, Demand Forecasting charts, AI Production Plans (Approval queue), Anomaly Detection feed, Inventory Intelligence, Business Insights, OCR Document Verification |
| `/settings` | **System** | Plant settings, Rate charts, RBAC Roles & Permissions, Hardware simulation mode, Audit logs |

---

## 2. Staff Mobile Application (React Native + Expo Router)

Navigation: **Role-Based Bottom Tabs + Stack Screens + Offline Sync Banner**.

| Screen / Route | Purpose & Offline Support |
|---|---|
| `/(auth)/login` | Staff login with `expo-secure-store` JWT + Biometric unlock |
| `/(tabs)/dashboard` | Shift overview, pending sync count, quick actions, alerts |
| `/(tabs)/tasks` | My assigned tasks (Collection, QC, Production, Dispatch) with completion tracking |
| `/collection/new` | **Offline-capable** Morning/Evening milk collection, FAT/SNF/Temp entry, Bluetooth analyzer sync, unique `clientRequestId` |
| `/quality/test` | **Offline-capable** Raw milk / batch QC readings + photo capture |
| `/tanks/index` | Tank stock levels, temperature logging, milk transfer, CIP log |
| `/production/batches` | Active batches, process readings (temp, pH), step completion |
| `/packaging/index` | Variant packaging count, damaged unit entry, batch label QR print/scan |
| `/inventory/scan` | QR/Barcode lot scanning for stock check, transfer, or picking |
| `/dispatch/index` | Vehicle loading, batch scanning, delivery confirmation with photo/signature & shortage capture |
| `/notifications` | Push notifications (FCM) & operational alerts |
| `/profile` | Shift info, offline queue manager, sync diagnostics, logout |

---

## 3. Distributor Mobile Application (React Native + Expo Router)

Navigation: **Bottom Tabs (Home, Catalogue, Orders, Finance, Profile) — Strictly scoped to authenticated `distributor_id`**.

| Screen / Route | Purpose |
|---|---|
| `/(auth)/login` | Distributor login with `expo-secure-store` |
| `/(tabs)/home` | Credit limit gauge, outstanding balance, active order status, quick reorder |
| `/(tabs)/catalogue` | Live available stock & distributor-specific pricing (Milk, Curd, Paneer variants) |
| `/catalogue/[variantId]` | Product details, shelf life, unit pricing, add to cart |
| `/cart` | Cart review, GST breakdown, credit limit check |
| `/checkout` | Delivery date/slot selection, order notes, place order |
| `/(tabs)/orders` | Order history & status filters |
| `/orders/[id]` | Live order tracking, partial fulfillment details, dispatch vehicle info |
| `/(tabs)/finance` | Invoices list (PDF download), Payment history, Outstanding balance |
| `/returns/new` | Submit damaged/expired return request |
| `/retailers/index` | Manage linked retailers, shop details, route info, secondary sales |
| `/notifications` | Order approvals, dispatch alerts, payment reminders |
| `/profile` | Business & GST profile, payment terms, support, logout |
