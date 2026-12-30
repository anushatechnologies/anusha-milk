import { Tabs } from "expo-router";
import { LayoutDashboard, CheckSquare, User } from "lucide-react-native";
import type { ComponentType, ReactNode } from "react";

const AppTabs = Tabs as unknown as ComponentType<{
  screenOptions?: Record<string, unknown>;
  children?: ReactNode;
}> & {
  Screen: ComponentType<{
    name: string;
    options?: Record<string, unknown>;
  }>;
};

const DashboardIcon = LayoutDashboard as unknown as ComponentType<{ color: string; size: number }>;
const TasksIcon = CheckSquare as unknown as ComponentType<{ color: string; size: number }>;
const UserIcon = User as unknown as ComponentType<{ color: string; size: number }>;

export default function StaffTabsLayout() {
  return (
    <AppTabs
      screenOptions={{
        tabBarActiveTintColor: "#137C55",
        tabBarInactiveTintColor: "#5B6E64",
        headerStyle: { backgroundColor: "#FFFFFF" },
        headerTintColor: "#25352D",
      }}
    >
      <AppTabs.Screen
        name="dashboard"
        options={{
          title: "Plant Home",
          tabBarIcon: ({ color, size }: { color: string; size: number }) => (
            <DashboardIcon color={color} size={size} />
          ),
        }}
      />
      <AppTabs.Screen
        name="tasks"
        options={{
          title: "My Tasks",
          tabBarIcon: ({ color, size }: { color: string; size: number }) => (
            <TasksIcon color={color} size={size} />
          ),
        }}
      />
      <AppTabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size }: { color: string; size: number }) => (
            <UserIcon color={color} size={size} />
          ),
        }}
      />
    </AppTabs>
  );
}
