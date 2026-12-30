import {
  LayoutDashboard,
  Users,
  Building2,
  Droplets,
  ShieldCheck,
  Database,
  Factory,
  Package,
  Boxes,
  Store,
  ShoppingBag,
  ClipboardList,
  Truck,
  IndianRupee,
  UserCheck,
  FileBarChart2,
  Sparkles,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  group: "Operations" | "Manufacturing" | "Commercial" | "Intelligence";
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, group: "Operations" },
  { label: "Farmers", href: "/farmers", icon: Users, group: "Operations" },
  { label: "Collection Centers", href: "/centers", icon: Building2, group: "Operations" },
  { label: "Milk Procurement", href: "/procurement", icon: Droplets, group: "Operations" },
  { label: "Quality Control", href: "/quality", icon: ShieldCheck, group: "Operations" },
  { label: "Milk Tanks", href: "/tanks", icon: Database, group: "Operations" },
  { label: "Production", href: "/production", icon: Factory, group: "Manufacturing" },
  { label: "Packaging", href: "/packaging", icon: Package, group: "Manufacturing" },
  { label: "Inventory (FEFO)", href: "/inventory", icon: Boxes, group: "Manufacturing" },
  { label: "Distributors", href: "/distributors", icon: Store, group: "Commercial" },
  { label: "Retailers", href: "/retailers", icon: ShoppingBag, group: "Commercial" },
  { label: "Sales & Orders", href: "/orders", icon: ClipboardList, group: "Commercial" },
  { label: "Dispatch", href: "/dispatch", icon: Truck, group: "Commercial" },
  { label: "Finance & Ledger", href: "/finance", icon: IndianRupee, group: "Commercial" },
  { label: "Employees", href: "/employees", icon: UserCheck, group: "Intelligence" },
  { label: "Reports", href: "/reports", icon: FileBarChart2, group: "Intelligence" },
  { label: "AI Intelligence", href: "/ai", icon: Sparkles, group: "Intelligence" },
  { label: "Settings", href: "/settings", icon: Settings, group: "Intelligence" },
];
