import { Tabs } from "expo-router";
import { Home, ShoppingBag, ClipboardList, IndianRupee, User } from "lucide-react-native";
import type { ComponentType, ReactNode } from "react";

const AppTabs = Tabs as unknown as ComponentType<{
  screenOptions?: Record<string, unknown>;
  children?: ReactNode;
}> & {
  Screen: ComponentType<{ name: string; options?: Record<string, unknown> }>;
};

const HomeIcon = Home as unknown as ComponentType<{ color: string; size: number }>;
const BagIcon = ShoppingBag as unknown as ComponentType<{ color: string; size: number }>;
const OrdersIcon = ClipboardList as unknown as ComponentType<{ color: string; size: number }>;
const FinanceIcon = IndianRupee as unknown as ComponentType<{ color: string; size: number }>;
const UserIcon = User as unknown as ComponentType<{ color: string; size: number }>;

export default function DistributorTabsLayout() {
  return (
    <AppTabs
      screenOptions={{
        tabBarActiveTintColor: "#137C55",
        tabBarInactiveTintColor: "#5B6E64",
        headerStyle: { backgroundColor: "#FFFFFF" },
        headerTintColor: "#25352D",
      }}
    >
      <AppTabs.Screen name="home" options={{ title: "Home", tabBarIcon: ({ color, size }: { color: string; size: number }) => <HomeIcon color={color} size={size} /> }} />
      <AppTabs.Screen name="catalogue" options={{ title: "Catalogue", tabBarIcon: ({ color, size }: { color: string; size: number }) => <BagIcon color={color} size={size} /> }} />
      <AppTabs.Screen name="orders" options={{ title: "Orders", tabBarIcon: ({ color, size }: { color: string; size: number }) => <OrdersIcon color={color} size={size} /> }} />
      <AppTabs.Screen name="finance" options={{ title: "Finance", tabBarIcon: ({ color, size }: { color: string; size: number }) => <FinanceIcon color={color} size={size} /> }} />
      <AppTabs.Screen name="profile" options={{ title: "Profile", tabBarIcon: ({ color, size }: { color: string; size: number }) => <UserIcon color={color} size={size} /> }} />
    </AppTabs>
  );
}
