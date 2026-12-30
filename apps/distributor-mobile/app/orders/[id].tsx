import { View, Text, StyleSheet } from "react-native";
import { useLocalSearchParams } from "expo-router";

export default function OrderTrackingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Order Tracking</Text>
        <Text style={styles.sub}>Order ID: {id}</Text>
        <Text style={styles.meta}>Live status updates from plant approval through dispatch delivery.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F9F7", padding: 16 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 10, padding: 16, borderWidth: 1, borderColor: "#DCE5DF" },
  title: { fontSize: 16, fontWeight: "700", color: "#25352D" },
  sub: { fontSize: 13, color: "#137C55", marginTop: 6 },
  meta: { fontSize: 12, color: "#5B6E64", marginTop: 6 },
});
