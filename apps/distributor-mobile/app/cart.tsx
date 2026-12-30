import { View, Text, FlatList, Pressable, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useCartStore } from "@/stores/cart-store";

export default function CartScreen() {
  const router = useRouter();
  const { items, updateQty, getTotals } = useCartStore();
  const totals = getTotals();

  return (
    <View style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.productVariantId}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View>
              <Text style={styles.title}>{item.name}</Text>
              <Text style={styles.sub}>₹{item.unitPrice.toFixed(2)} × {item.quantity}</Text>
            </View>
            <View style={styles.qtyRow}>
              <Pressable style={styles.qtyBtn} onPress={() => updateQty(item.productVariantId, item.quantity - 1)}>
                <Text>-</Text>
              </Pressable>
              <Text style={styles.qtyText}>{item.quantity}</Text>
              <Pressable style={styles.qtyBtn} onPress={() => updateQty(item.productVariantId, item.quantity + 1)}>
                <Text>+</Text>
              </Pressable>
            </View>
          </View>
        )}
      />

      <View style={styles.footer}>
        <Text style={styles.total}>Grand Total (incl. GST): ₹{totals.grandTotal.toFixed(2)}</Text>
        <Pressable
          style={styles.checkoutBtn}
          disabled={items.length === 0}
          onPress={() => router.push("/checkout")}
        >
          <Text style={styles.checkoutText}>Proceed to Checkout</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F9F7" },
  card: { backgroundColor: "#FFFFFF", borderRadius: 10, padding: 14, borderWidth: 1, borderColor: "#DCE5DF", flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 14, fontWeight: "700", color: "#25352D" },
  sub: { fontSize: 12, color: "#5B6E64", marginTop: 2 },
  qtyRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  qtyBtn: { borderWidth: 1, borderColor: "#DCE5DF", borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 },
  qtyText: { fontSize: 14, fontWeight: "600" },
  footer: { backgroundColor: "#FFFFFF", padding: 16, borderTopWidth: 1, borderColor: "#DCE5DF", gap: 10 },
  total: { fontSize: 16, fontWeight: "700", color: "#25352D" },
  checkoutBtn: { backgroundColor: "#137C55", borderRadius: 8, padding: 14, alignItems: "center" },
  checkoutText: { color: "#FFFFFF", fontWeight: "600" },
});
