import { ScrollView, View, Text, Pressable, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api";

export default function DistributorHomeScreen() {
  const router = useRouter();
  const { data: me } = useQuery({
    queryKey: ["dist-me"],
    queryFn: () =>
      apiRequest<{
        fullName: string;
        distributor: { businessName: string; creditLimit: string; outstandingBalance: string } | null;
      }>("/auth/me"),
  });

  const limit = Number(me?.distributor?.creditLimit ?? 0);
  const outstanding = Number(me?.distributor?.outstandingBalance ?? 0);
  const available = Math.max(0, limit - outstanding);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.title}>{me?.distributor?.businessName ?? "Distributor Portal"}</Text>
        <Text style={styles.sub}>Available Credit: ₹{available.toLocaleString("en-IN")}</Text>
        <Text style={styles.meta}>Outstanding: ₹{outstanding.toLocaleString("en-IN")} / Limit ₹{limit.toLocaleString("en-IN")}</Text>
      </View>

      <View style={styles.grid}>
        <Pressable style={styles.action} onPress={() => router.push("/(tabs)/catalogue")}>
          <Text style={styles.actionText}>Order Fresh Stock</Text>
        </Pressable>
        <Pressable style={styles.action} onPress={() => router.push("/cart")}>
          <Text style={styles.actionText}>View Cart</Text>
        </Pressable>
        <Pressable style={styles.action} onPress={() => router.push("/retailers")}>
          <Text style={styles.actionText}>My Retailers</Text>
        </Pressable>
        <Pressable style={styles.action} onPress={() => router.push("/returns/new")}>
          <Text style={styles.actionText}>Submit Return</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F9F7" },
  content: { padding: 16, gap: 16 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 10, padding: 16, borderWidth: 1, borderColor: "#DCE5DF" },
  title: { fontSize: 18, fontWeight: "700", color: "#25352D" },
  sub: { fontSize: 15, fontWeight: "600", color: "#137C55", marginTop: 6 },
  meta: { fontSize: 12, color: "#5B6E64", marginTop: 4 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  action: { width: "48%", backgroundColor: "#FFFFFF", borderRadius: 10, padding: 16, borderWidth: 1, borderColor: "#DCE5DF" },
  actionText: { fontSize: 14, fontWeight: "600", color: "#137C55" },
});
