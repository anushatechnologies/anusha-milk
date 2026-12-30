import { useState } from "react";
import { View, Text, Pressable, StyleSheet, Alert } from "react-native";
import { useRouter } from "expo-router";
import { apiRequest } from "@/lib/api";
import { useCartStore } from "@/stores/cart-store";

export default function CheckoutScreen() {
  const router = useRouter();
  const { items, getTotals, clearCart } = useCartStore();
  const totals = getTotals();
  const [submitting, setSubmitting] = useState(false);

  async function placeOrder() {
    setSubmitting(true);
    try {
      const order = await apiRequest<{ orderNumber: string }>("/orders", {
        method: "POST",
        body: JSON.stringify({
          deliveryDate: new Date().toISOString().slice(0, 10),
          items: items.map((i) => ({
            productVariantId: i.productVariantId,
            quantity: i.quantity,
          })),
        }),
      });
      clearCart();
      Alert.alert("Order Placed", `Order ${order.orderNumber} submitted for approval.`);
      router.replace("/(tabs)/orders");
    } catch (err) {
      Alert.alert("Order Blocked", err instanceof Error ? err.message : "Failed to place order");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Order Summary</Text>
        <Text style={styles.row}>Subtotal: ₹{totals.subtotal.toFixed(2)}</Text>
        <Text style={styles.row}>GST: ₹{totals.taxTotal.toFixed(2)}</Text>
        <Text style={styles.grand}>Total Payable: ₹{totals.grandTotal.toFixed(2)}</Text>
      </View>

      <Pressable style={styles.btn} onPress={placeOrder} disabled={submitting || items.length === 0}>
        <Text style={styles.btnText}>{submitting ? "Placing Order..." : "Confirm & Place Order"}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F9F7", padding: 16, gap: 16 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 10, padding: 16, borderWidth: 1, borderColor: "#DCE5DF", gap: 6 },
  title: { fontSize: 17, fontWeight: "700", color: "#25352D", marginBottom: 6 },
  row: { fontSize: 14, color: "#5B6E64" },
  grand: { fontSize: 16, fontWeight: "700", color: "#137C55", marginTop: 6 },
  btn: { backgroundColor: "#137C55", borderRadius: 8, padding: 14, alignItems: "center" },
  btnText: { color: "#FFFFFF", fontWeight: "600" },
});
