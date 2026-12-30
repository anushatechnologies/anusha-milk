import { View, Text, Pressable, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { apiRequest, clearTokens } from "@/lib/api";

export default function StaffProfileScreen() {
  const router = useRouter();
  const { data } = useQuery({
    queryKey: ["staff-me"],
    queryFn: () => apiRequest<{ fullName: string; phone: string; roles: string[] }>("/auth/me"),
  });

  async function onLogout() {
    await apiRequest("/auth/logout", { method: "POST" }).catch(() => {});
    await clearTokens();
    router.replace("/(auth)/login");
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.name}>{data?.fullName ?? "Plant Staff"}</Text>
        <Text style={styles.sub}>{data?.phone ?? ""}</Text>
        <Text style={styles.roles}>Roles: {(data?.roles ?? []).join(", ")}</Text>
      </View>

      <Pressable style={styles.logoutBtn} onPress={onLogout}>
        <Text style={styles.logoutText}>Sign Out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F9F7", padding: 16, gap: 16 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 10, padding: 16, borderWidth: 1, borderColor: "#DCE5DF" },
  name: { fontSize: 18, fontWeight: "700", color: "#25352D" },
  sub: { fontSize: 13, color: "#5B6E64", marginTop: 4 },
  roles: { fontSize: 12, color: "#137C55", marginTop: 8 },
  logoutBtn: { backgroundColor: "#DC2626", borderRadius: 8, padding: 14, alignItems: "center" },
  logoutText: { color: "#FFFFFF", fontWeight: "600" },
});
