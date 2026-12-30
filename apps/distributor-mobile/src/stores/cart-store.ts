import { create } from "zustand";

export interface CartItem {
  productVariantId: string;
  sku: string;
  name: string;
  unitPrice: number;
  gstPercent: number;
  availableStock: number;
  quantity: number;
}

interface CartState {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "quantity">, qty?: number) => void;
  updateQty: (productVariantId: string, qty: number) => void;
  clearCart: () => void;
  getTotals: () => { subtotal: number; taxTotal: number; grandTotal: number };
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  addItem: (item, qty = 1) =>
    set((s) => {
      const existing = s.items.find((i) => i.productVariantId === item.productVariantId);
      if (existing) {
        const nextQty = Math.min(item.availableStock, existing.quantity + qty);
        return {
          items: s.items.map((i) =>
            i.productVariantId === item.productVariantId ? { ...i, quantity: nextQty } : i
          ),
        };
      }
      const initialQty = Math.min(item.availableStock, Math.max(1, qty));
      return { items: [...s.items, { ...item, quantity: initialQty }] };
    }),
  updateQty: (productVariantId, qty) =>
    set((s) => {
      if (qty <= 0) {
        return { items: s.items.filter((i) => i.productVariantId !== productVariantId) };
      }
      return {
        items: s.items.map((i) =>
          i.productVariantId === productVariantId
            ? { ...i, quantity: Math.min(i.availableStock, qty) }
            : i
        ),
      };
    }),
  clearCart: () => set({ items: [] }),
  getTotals: () => {
    const items = get().items;
    let subtotal = 0;
    let taxTotal = 0;
    for (const i of items) {
      const base = i.unitPrice * i.quantity;
      const tax = Number(((base * i.gstPercent) / 100).toFixed(2));
      subtotal += base;
      taxTotal += tax;
    }
    return {
      subtotal: Number(subtotal.toFixed(2)),
      taxTotal: Number(taxTotal.toFixed(2)),
      grandTotal: Number((subtotal + taxTotal).toFixed(2)),
    };
  },
}));
