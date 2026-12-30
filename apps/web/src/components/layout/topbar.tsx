"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  Bell,
  Moon,
  Sun,
  LogOut,
  ChevronRight,
  Calendar,
  User,
} from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { useUIStore } from "@/stores/ui-store";
import { NAV_ITEMS } from "./nav-config";
import { Button } from "@/components/ui/button";

export function Topbar() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    darkMode,
    toggleDarkMode,
    searchOpen,
    setSearchOpen,
    dateRangePreset,
    setDateRangePreset,
    addToast,
  } = useUIStore();
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setSearchOpen]);

  const segments = pathname.split("/").filter(Boolean);
  const filteredNav = NAV_ITEMS.filter((i) =>
    i.label.toLowerCase().includes(query.toLowerCase())
  );

  async function handleLogout() {
    await fetch("/api/v1/auth/logout", { method: "POST" }).catch(() => {});
    addToast({ title: "Signed out", variant: "default" });
    router.push("/login");
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card/90 px-4 backdrop-blur-sm md:px-6">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-1.5 text-sm">
        <Link href="/dashboard" className="text-muted-foreground hover:text-foreground">
          Plant
        </Link>
        {segments.map((seg, idx) => (
          <span key={seg} className="flex items-center gap-1.5">
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
            <span
              className={
                idx === segments.length - 1
                  ? "font-medium capitalize text-foreground"
                  : "capitalize text-muted-foreground"
              }
            >
              {seg}
            </span>
          </span>
        ))}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          className="hidden gap-2 text-muted-foreground sm:inline-flex"
          onClick={() => setSearchOpen(true)}
        >
          <Search className="h-3.5 w-3.5" />
          <span>Search modules...</span>
          <kbd className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-mono">⌘K</kbd>
        </Button>

        <div className="hidden items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-xs md:flex">
          <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
          <select
            value={dateRangePreset}
            onChange={(e) => setDateRangePreset(e.target.value as "today" | "7d" | "30d")}
            className="bg-transparent text-xs font-medium outline-none"
            aria-label="Date range filter"
          >
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={toggleDarkMode}
          aria-label="Toggle dark mode"
        >
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>

        <Button
          variant="ghost"
          size="icon"
          aria-label="Notifications"
          onClick={() =>
            addToast({
              title: "All systems operational",
              description: "No unread critical tank or expiry alerts.",
            })
          }
        >
          <Bell className="h-4 w-4" />
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={handleLogout}
          className="gap-1.5"
          title="Sign out"
        >
          <User className="h-3.5 w-3.5 text-primary" />
          <span className="hidden sm:inline">Admin</span>
          <LogOut className="h-3.5 w-3.5 text-muted-foreground" />
        </Button>
      </div>

      {/* Global Search Dialog */}
      <Dialog.Root open={searchOpen} onOpenChange={setSearchOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs" />
          <Dialog.Content className="fixed left-1/2 top-24 z-50 w-full max-w-lg -translate-x-1/2 rounded-lg border border-border bg-card p-3 shadow-2xl">
            <Dialog.Title className="sr-only">Global Module Search</Dialog.Title>
            <div className="flex items-center gap-2 border-b border-border pb-2.5">
              <Search className="h-4 w-4 text-muted-foreground" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to module (e.g. Procurement, FEFO, AI)..."
                className="w-full bg-transparent text-sm outline-none"
              />
            </div>
            <div className="mt-2 max-h-64 overflow-y-auto">
              {filteredNav.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.href}
                    onClick={() => {
                      setSearchOpen(false);
                      setQuery("");
                      router.push(item.href);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm hover:bg-muted"
                  >
                    <Icon className="h-4 w-4 text-primary" />
                    <span>{item.label}</span>
                    <span className="ml-auto text-xs text-muted-foreground">{item.group}</span>
                  </button>
                );
              })}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </header>
  );
}
