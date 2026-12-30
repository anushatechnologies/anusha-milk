import { View, Text, StyleSheet } from "react-native";

export default function DistributorNotificationsScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Order &amp; Payment Alerts</Text>
        <Text style={styles.sub}>Real-time push alerts for order approvals, dispatch departures, and invoice due reminders.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F9F7", padding: 16 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 10, padding: 16, borderWidth: 1, borderColor: "#DCE5DF" },
  title: { fontSize: 15, fontWeight: "700", color: "#25352D" },
  sub: { fontSize: 13, color: "#5B6E64", marginTop: 6 },
});
