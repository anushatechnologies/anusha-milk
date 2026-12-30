import { FlatList, View, Text, Pressable, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api";

export default function DistributorOrdersScreen() {
  const router = useRouter();
  const { data } = useQuery({
    queryKey: ["dist-orders"],
    queryFn: () =>
      apiRequest<Array<{ id: string; orderNumber: string; status: string; grandTotal: string }>>("/orders"),
  });

  return (
    <View style={styles.container}>
      <FlatList
        data={data ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        renderItem={({ item }) => (
          <Pressable style={styles.card} onPress={() => router.push(`/orders/${item.id}` as never)}>
            <Text style={styles.title}>{item.orderNumber}</Text>
            <Text style={styles.sub}>Status: {item.status} · ₹{Number(item.grandTotal).toLocaleString("en-IN")}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F9F7" },
  card: { backgroundColor: "#FFFFFF", borderRadius: 10, padding: 14, borderWidth: 1, borderColor: "#DCE5DF" },
  title: { fontSize: 15, fontWeight: "700", color: "#25352D" },
  sub: { fontSize: 12, color: "#137C55", marginTop: 4 },
});
