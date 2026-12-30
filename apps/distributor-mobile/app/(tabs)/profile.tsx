import { View, Text, Pressable, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { apiRequest, clearTokens } from "@/lib/api";

export default function DistributorProfileScreen() {
  const router = useRouter();
  const { data } = useQuery({
    queryKey: ["dist-me"],
    queryFn: () =>
      apiRequest<{ fullName: string; phone: string; distributor: { code: string; businessName: string } | null }>("/auth/me"),
  });

  async function onLogout() {
    await apiRequest("/auth/logout", { method: "POST" }).catch(() => {});
    await clearTokens();
    router.replace("/(auth)/login");
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>{data?.distributor?.businessName ?? data?.fullName ?? "Distributor"}</Text>
        <Text style={styles.sub}>{data?.distributor?.code ?? ""} · {data?.phone ?? ""}</Text>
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
  title: { fontSize: 17, fontWeight: "700", color: "#25352D" },
  sub: { fontSize: 13, color: "#5B6E64", marginTop: 4 },
  logoutBtn: { backgroundColor: "#DC2626", borderRadius: 8, padding: 14, alignItems: "center" },
  logoutText: { color: "#FFFFFF", fontWeight: "600" },
});
