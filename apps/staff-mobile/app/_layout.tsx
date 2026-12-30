import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { useState, type ComponentType } from "react";

const AppStack = Stack as unknown as ComponentType<{
  screenOptions?: { headerShown?: boolean };
}>;

export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <AppStack screenOptions={{ headerShown: false }} />
    </QueryClientProvider>
  );
}
