import { beforeEach, describe, expect, it } from "vitest";
import { useCartStore } from "../cart-store";

describe("Distributor Mobile Cart Store", () => {
  beforeEach(() => {
    useCartStore.getState().clearCart();
  });

  it("caps item quantity at availableStock and computes GST totals", () => {
    const store = useCartStore.getState();
    store.addItem(
      {
        productVariantId: "var-paneer",
        sku: "PNR-200G",
        name: "Malai Paneer 200 g",
        unitPrice: 80,
        gstPercent: 5,
        availableStock: 10,
      },
      12
    );

    const items = useCartStore.getState().items;
    expect(items[0].quantity).toBe(10);

    const totals = useCartStore.getState().getTotals();
    expect(totals).toEqual({ subtotal: 800, taxTotal: 40, grandTotal: 840 });
  });

  it("removes items when quantity is updated to zero", () => {
    const store = useCartStore.getState();
    store.addItem({
      productVariantId: "var-milk",
      sku: "MLK-1L",
      name: "Toned Milk 1 L",
      unitPrice: 48,
      gstPercent: 0,
      availableStock: 50,
    });

    useCartStore.getState().updateQty("var-milk", 0);
    expect(useCartStore.getState().items.length).toBe(0);
  });
});
