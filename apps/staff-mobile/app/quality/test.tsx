import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, Alert } from "react-native";
import { apiRequest } from "@/lib/api";
import { enqueueOfflineAction, generateClientUuid } from "@/lib/offline-queue";

export default function StaffQualityScreen() {
  const [referenceId, setReferenceId] = useState("");
  const [fat, setFat] = useState("4.3");
  const [snf, setSnf] = useState("8.5");

  async function submitQc() {
    const payload = {
      clientRequestId: generateClientUuid(),
      referenceType: "RAW_MILK",
      referenceId,
      overallStatus: "APPROVED",
      readings: [
        { parameterCode: "FAT", parameterName: "Fat", unit: "%", measuredValue: fat, isPass: true },
        { parameterCode: "SNF", parameterName: "SNF", unit: "%", measuredValue: snf, isPass: true },
      ],
    };
    try {
      await apiRequest("/quality/checks", { method: "POST", body: JSON.stringify(payload) });
      Alert.alert("QC Saved", "Quality test recorded.");
    } catch {
      await enqueueOfflineAction({ endpoint: "/quality/checks", method: "POST", payload, label: "QC Check" });
      Alert.alert("Saved Offline", "Queued for sync.");
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Quality Control Testing</Text>
      <TextInput style={styles.input} placeholder="Collection / Batch UUID" value={referenceId} onChangeText={setReferenceId} />
      <TextInput style={styles.input} placeholder="FAT %" value={fat} onChangeText={setFat} keyboardType="numeric" />
      <TextInput style={styles.input} placeholder="SNF %" value={snf} onChangeText={setSnf} keyboardType="numeric" />
      <Pressable style={styles.btn} onPress={submitQc}><Text style={styles.btnText}>Submit QC Test</Text></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F9F7", padding: 16, gap: 12 },
  title: { fontSize: 18, fontWeight: "700", color: "#25352D" },
  input: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#DCE5DF", borderRadius: 8, padding: 10 },
  btn: { backgroundColor: "#137C55", borderRadius: 8, padding: 14, alignItems: "center" },
  btnText: { color: "#FFFFFF", fontWeight: "600" },
});
