import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, Alert, ScrollView } from "react-native";
import { apiRequest } from "@/lib/api";
import { enqueueOfflineAction, generateClientUuid } from "@/lib/offline-queue";

export default function OfflineCollectionScreen() {
  const [farmerId, setFarmerId] = useState("");
  const [quantityLiters, setQuantityLiters] = useState("45");
  const [fatPercent, setFatPercent] = useState("4.4");
  const [snfPercent, setSnfPercent] = useState("8.6");
  const [submitting, setSubmitting] = useState(false);

  async function submitCollection() {
    setSubmitting(true);
    const payload = {
      clientRequestId: generateClientUuid(),
      collectionDate: new Date().toISOString().slice(0, 10),
      shift: "MORNING",
      sourceType: "DIRECT_FARMER",
      farmerId,
      milkType: "COW",
      quantityLiters: Number(quantityLiters),
      fatPercent: Number(fatPercent),
      snfPercent: Number(snfPercent),
    };

    try {
      await apiRequest("/procurement/collections", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      Alert.alert("Success", "Milk collection recorded on plant server.");
    } catch {
      await enqueueOfflineAction({
        endpoint: "/procurement/collections",
        method: "POST",
        payload,
        label: `Milk ${quantityLiters}L`,
      });
      Alert.alert("Saved Offline", "Network unavailable. Queued safely with idempotency key for sync.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Morning/Evening Milk Collection</Text>
      <Text style={styles.label}>Farmer UUID</Text>
      <TextInput style={styles.input} value={farmerId} onChangeText={setFarmerId} placeholder="Farmer ID" />
      <Text style={styles.label}>Quantity (Liters)</Text>
      <TextInput style={styles.input} value={quantityLiters} onChangeText={setQuantityLiters} keyboardType="numeric" />
      <Text style={styles.label}>FAT %</Text>
      <TextInput style={styles.input} value={fatPercent} onChangeText={setFatPercent} keyboardType="numeric" />
      <Text style={styles.label}>SNF %</Text>
      <TextInput style={styles.input} value={snfPercent} onChangeText={setSnfPercent} keyboardType="numeric" />

      <Pressable style={styles.button} onPress={submitCollection} disabled={submitting}>
        <Text style={styles.buttonText}>{submitting ? "Submitting..." : "Submit Collection"}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F9F7" },
  content: { padding: 16 },
  title: { fontSize: 18, fontWeight: "700", color: "#25352D", marginBottom: 12 },
  label: { fontSize: 12, fontWeight: "600", color: "#25352D", marginTop: 10, marginBottom: 4 },
  input: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#DCE5DF", borderRadius: 8, padding: 10 },
  button: { backgroundColor: "#137C55", borderRadius: 8, padding: 14, alignItems: "center", marginTop: 20 },
  buttonText: { color: "#FFFFFF", fontWeight: "600" },
});
