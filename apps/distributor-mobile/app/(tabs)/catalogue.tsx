import { FlatList, View, Text, Pressable, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api";
import { useCartStore } from "@/stores/cart-store";

interface CatalogueItem {
  id: string;
  sku: string;
  name: string;
  unitPrice: number;
  gstPercent: number;
  availableStock: number;
}

export default function DistributorCatalogueScreen() {
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);
  const cartCount = useCartStore((s) => s.items.reduce((acc, i) => acc + i.quantity, 0));

  const { data } = useQuery({
    queryKey: ["dist-catalogue"],
    queryFn: () => apiRequest<CatalogueItem[]>("/catalogue"),
  });

  return (
    <View style={styles.container}>
      <Pressable style={styles.cartBar} onPress={() => router.push("/cart")}>
        <Text style={styles.cartBarText}>Cart ({cartCount} units) · Proceed to Checkout →</Text>
      </Pressable>

      <FlatList
        data={data ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Pressable onPress={() => router.push(`/catalogue/${item.id}` as never)}>
              <Text style={styles.title}>{item.name}</Text>
              <Text style={styles.sub}>₹{item.unitPrice.toFixed(2)} · Stock: {item.availableStock}</Text>
            </Pressable>
            <Pressable
              style={styles.addBtn}
              disabled={item.availableStock <= 0}
              onPress={() =>
                addItem({
                  productVariantId: item.id,
                  sku: item.sku,
                  name: item.name,
                  unitPrice: item.unitPrice,
                  gstPercent: item.gstPercent,
                  availableStock: item.availableStock,
                })
              }
            >
              <Text style={styles.addBtnText}>{item.availableStock > 0 ? "Add to Cart" : "Out of Stock"}</Text>
            </Pressable>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F9F7" },
  cartBar: { backgroundColor: "#137C55", padding: 12, alignItems: "center" },
  cartBarText: { color: "#FFFFFF", fontWeight: "600", fontSize: 13 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 10, padding: 14, borderWidth: 1, borderColor: "#DCE5DF", flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 14, fontWeight: "700", color: "#25352D" },
  sub: { fontSize: 12, color: "#5B6E64", marginTop: 3 },
  addBtn: { backgroundColor: "#137C55", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  addBtnText: { color: "#FFFFFF", fontSize: 12, fontWeight: "600" },
});
