import { FlatList, View, Text, StyleSheet } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api";

export default function DistributorFinanceScreen() {
  const { data } = useQuery({
    queryKey: ["dist-invoices"],
    queryFn: () =>
      apiRequest<Array<{ id: string; invoiceNumber: string; totalAmount: string; paidAmount: string; status: string }>>("/invoices"),
  });

  return (
    <View style={styles.container}>
      <FlatList
        data={data ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.title}>{item.invoiceNumber} · {item.status}</Text>
            <Text style={styles.sub}>
              Total: ₹{Number(item.totalAmount).toLocaleString("en-IN")} · Paid: ₹{Number(item.paidAmount).toLocaleString("en-IN")}
            </Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F9F7" },
  card: { backgroundColor: "#FFFFFF", borderRadius: 10, padding: 14, borderWidth: 1, borderColor: "#DCE5DF" },
  title: { fontSize: 14, fontWeight: "700", color: "#25352D" },
  sub: { fontSize: 12, color: "#5B6E64", marginTop: 4 },
});
