-- ============================================================================
-- DairyFlow AI — PostgreSQL Integrity Check Constraints & Partial Indexes
-- Applied after Prisma schema push / migration.
-- ============================================================================

ALTER TABLE milk_tanks
  DROP CONSTRAINT IF EXISTS chk_milk_tanks_volume_bounds,
  ADD CONSTRAINT chk_milk_tanks_volume_bounds
    CHECK (current_volume_liters >= 0 AND current_volume_liters <= capacity_liters);

ALTER TABLE milk_collections
  DROP CONSTRAINT IF EXISTS chk_milk_collections_positive_qty,
  ADD CONSTRAINT chk_milk_collections_positive_qty
    CHECK (quantity_liters > 0 AND fat_percent >= 0 AND snf_percent >= 0);

ALTER TABLE inventory_lots
  DROP CONSTRAINT IF EXISTS chk_inventory_lots_non_negative,
  ADD CONSTRAINT chk_inventory_lots_non_negative
    CHECK (quantity_available >= 0 AND quantity_reserved >= 0);

ALTER TABLE sales_order_items
  DROP CONSTRAINT IF EXISTS chk_sales_order_items_qty,
  ADD CONSTRAINT chk_sales_order_items_qty
    CHECK (ordered_qty > 0 AND fulfilled_qty >= 0 AND fulfilled_qty <= ordered_qty);

-- Prevent duplicate CENTER_AGGREGATE entries for the same center + date + shift
CREATE UNIQUE INDEX IF NOT EXISTS uq_center_aggregate_per_shift
  ON milk_collections (collection_center_id, collection_date, shift)
  WHERE source_type = 'CENTER_AGGREGATE' AND collection_center_id IS NOT NULL;
