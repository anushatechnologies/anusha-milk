import { FlatList, View, Text, StyleSheet } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/api";

export default function StaffTanksScreen() {
  const { data } = useQuery({
    queryKey: ["staff-tanks"],
    queryFn: () =>
      apiRequest<Array<{ id: string; tankCode: string; name: string; currentVolumeLiters: string; capacityLiters: string; currentTempC: string | null }>>("/tanks"),
  });

  return (
    <View style={styles.container}>
      <FlatList
        data={data ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.title}>{item.tankCode} · {item.name}</Text>
            <Text style={styles.sub}>
              {Number(item.currentVolumeLiters)} / {Number(item.capacityLiters)} L · Temp {item.currentTempC ?? "—"}°C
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
  title: { fontSize: 15, fontWeight: "700", color: "#25352D" },
  sub: { fontSize: 13, color: "#137C55", marginTop: 4 },
});
