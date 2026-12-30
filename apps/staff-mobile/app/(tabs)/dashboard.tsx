import { useEffect, useState } from "react";
import { ScrollView, View, Text, Pressable, StyleSheet, Alert } from "react-native";
import { useRouter } from "expo-router";
import { getOfflineQueue, syncOfflineQueue } from "@/lib/offline-queue";

const QUICK_MODULES = [
  { title: "Milk Collection (Offline)", route: "/collection/new" },
  { title: "Quality Testing", route: "/quality/test" },
  { title: "Milk Tanks & Temp", route: "/tanks" },
  { title: "Production Batches", route: "/production/batches" },
  { title: "Packaging Logs", route: "/packaging" },
  { title: "Inventory QR Scan", route: "/inventory/scan" },
  { title: "Dispatch & Delivery", route: "/dispatch" },
  { title: "Notifications", route: "/notifications" },
] as const;

export default function StaffDashboardScreen() {
  const router = useRouter();
  const [pendingCount, setPendingCount] = useState(0);

  async function refreshQueueCount() {
    const q = await getOfflineQueue();
    setPendingCount(q.length);
  }

  useEffect(() => {
    refreshQueueCount();
  }, []);

  async function handleSync() {
    const res = await syncOfflineQueue();
    await refreshQueueCount();
    Alert.alert("Sync Complete", `Synced: ${res.synced}, Remaining: ${res.remaining}`);
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.syncBanner}>
        <View>
          <Text style={styles.syncTitle}>Offline Sync Queue</Text>
          <Text style={styles.syncSub}>{pendingCount} pending submissions</Text>
        </View>
        <Pressable style={styles.syncBtn} onPress={handleSync}>
          <Text style={styles.syncBtnText}>Sync Now</Text>
        </Pressable>
      </View>

      <Text style={styles.sectionTitle}>Plant Operations</Text>
      <View style={styles.grid}>
        {QUICK_MODULES.map((m) => (
          <Pressable
            key={m.route}
            style={styles.card}
            onPress={() => router.push(m.route as never)}
          >
            <Text style={styles.cardTitle}>{m.title}</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F9F7" },
  content: { padding: 16, gap: 16 },
  syncBanner: { backgroundColor: "#FFFFFF", borderRadius: 10, padding: 14, flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderWidth: 1, borderColor: "#DCE5DF" },
  syncTitle: { fontSize: 14, fontWeight: "700", color: "#25352D" },
  syncSub: { fontSize: 12, color: "#5B6E64", marginTop: 2 },
  syncBtn: { backgroundColor: "#137C55", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  syncBtnText: { color: "#FFFFFF", fontWeight: "600", fontSize: 12 },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: "#25352D" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  card: { width: "48%", backgroundColor: "#FFFFFF", borderRadius: 10, padding: 16, borderWidth: 1, borderColor: "#DCE5DF" },
  cardTitle: { fontSize: 14, fontWeight: "600", color: "#137C55" },
});
