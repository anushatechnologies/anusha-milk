# DairyFlow AI — Design System

## 1. Brand & Aesthetic Direction
Inspired by **Linear**, **Stripe Dashboard**, and **Vercel**: crisp high-craft surfaces, restrained borders, generous whitespace, tabular numerals for financial and volumetric data, and calm organic green accents tailored to dairy operations.

## 2. Color Palette

| Token | Light Mode | Dark Mode | Usage |
|---|---|---|---|
| `--primary` | `#137C55` | `#1FA371` | Primary CTAs, active nav, key metrics |
| `--primary-foreground` | `#FFFFFF` | `#091510` | Text on primary buttons |
| `--background` | `#F7F9F7` | `#0B120F` | App canvas background |
| `--surface` / `--card` | `#FFFFFF` | `#111C17` | Cards, tables, sidebars |
| `--surface-muted` | `#EEF3EF` | `#182620` | Hover states, subtle table headers |
| `--foreground` | `#25352D` | `#E6EFEA` | Primary body & heading text |
| `--muted-foreground` | `#5B6E64` | `#8FA69B` | Secondary labels, timestamps |
| `--border` | `#DCE5DF` | `#22352C` | 1px crisp card & table borders |
| `--success` | `#15803D` | `#22C55E` | Approved milk, healthy stock |
| `--warning` | `#D97706` | `#F59E0B` | Near-expiry, temp warning, hold |
| `--destructive` | `#DC2626` | `#EF4444` | Rejected milk, stock-out, overdue |

## 3. Typography
- **Font Family**: `Inter` (loaded via `next/font/google`) + `JetBrains Mono` for batch numbers, lot codes, and GST/invoice IDs.
- **Numeric Alignment**: `tabular-nums` on all tables, KPIs, FAT/SNF readings, liters, and INR (`₹`) amounts.

## 4. Layout & Component Standards
- **Radius**: `0.625rem` (`10px`) for cards, `0.5rem` (`8px`) for buttons/inputs, `9999px` for status pills.
- **Shadows**: Subtle hairline elevation (`0 1px 2px rgba(19, 124, 85, 0.05)`) rather than heavy drop shadows.
- **Data Tables**: Built on `@tanstack/react-table` with sticky headers, column visibility, search, server-side pagination, and CSV/Excel export.
- **States**: Every data view implements:
  1. **Skeleton Loader** (matching exact card/row geometry)
  2. **Empty State** (clear icon, explanation, and primary action button)
  3. **Error State** (retry action + diagnostic request ID)
  4. **Confirmation Dialog** (mandatory for milk rejection, batch release, stock adjustment, payment posting)
- **Charts**: Recharts with `#137C55` primary series, `#4FA882` secondary series, `#D97706` warning/wastage series, and custom frosted tooltips.
