import { useState } from "react";
import { View, Text, TextInput, StyleSheet } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api";

export default function StaffInventoryScanScreen() {
  const [lotQuery, setLotQuery] = useState("");
  const { data } = useQuery({
    queryKey: ["staff-lots"],
    queryFn: () =>
      apiRequest<Array<{ id: string; lotNumber: string; itemName: string; quantityAvailable: string }>>("/inventory/lots"),
  });

  const matched = (data ?? []).filter((l) =>
    l.lotNumber.toLowerCase().includes(lotQuery.toLowerCase())
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>QR / Barcode Lot Scanner</Text>
      <TextInput
        style={styles.input}
        placeholder="Scan or enter Lot #..."
        value={lotQuery}
        onChangeText={setLotQuery}
      />
      {matched.slice(0, 6).map((l) => (
        <View key={l.id} style={styles.card}>
          <Text style={styles.lot}>{l.lotNumber}</Text>
          <Text style={styles.sub}>{l.itemName} · Avail: {l.quantityAvailable}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F9F7", padding: 16, gap: 10 },
  title: { fontSize: 18, fontWeight: "700", color: "#25352D" },
  input: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#DCE5DF", borderRadius: 8, padding: 10 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 10, padding: 12, borderWidth: 1, borderColor: "#DCE5DF" },
  lot: { fontSize: 14, fontWeight: "700", color: "#137C55" },
  sub: { fontSize: 12, color: "#5B6E64", marginTop: 2 },
});
