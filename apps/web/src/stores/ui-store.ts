import { create } from "zustand";

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: "default" | "success" | "destructive";
}

interface UIState {
  sidebarCollapsed: boolean;
  darkMode: boolean;
  searchOpen: boolean;
  dateRangePreset: "today" | "7d" | "30d";
  toasts: ToastMessage[];
  toggleSidebar: () => void;
  toggleDarkMode: () => void;
  setSearchOpen: (open: boolean) => void;
  setDateRangePreset: (preset: "today" | "7d" | "30d") => void;
  addToast: (toast: Omit<ToastMessage, "id">) => void;
  dismissToast: (id: string) => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarCollapsed: false,
  darkMode: false,
  searchOpen: false,
  dateRangePreset: "today",
  toasts: [],
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  toggleDarkMode: () =>
    set((s) => {
      const next = !s.darkMode;
      if (typeof document !== "undefined") {
        document.documentElement.classList.toggle("dark", next);
      }
      return { darkMode: next };
    }),
  setSearchOpen: (open) => set({ searchOpen: open }),
  setDateRangePreset: (dateRangePreset) => set({ dateRangePreset }),
  addToast: (toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((s) => ({ toasts: [...s.toasts, { ...toast, id }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 4000);
  },
  dismissToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
