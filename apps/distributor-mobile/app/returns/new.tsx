import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, Alert } from "react-native";

export default function DistributorReturnScreen() {
  const [orderNumber, setOrderNumber] = useState("");
  const [reason, setReason] = useState("");

  function submitReturn() {
    Alert.alert("Return Submitted", `Return request for ${orderNumber || "order"} logged for plant review.`);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Submit Sales Return</Text>
      <TextInput style={styles.input} placeholder="Order Number (e.g. ORD-1234567)" value={orderNumber} onChangeText={setOrderNumber} />
      <TextInput style={styles.input} placeholder="Reason (Damaged / Short-dated)" value={reason} onChangeText={setReason} />
      <Pressable style={styles.btn} onPress={submitReturn}>
        <Text style={styles.btnText}>Submit Return Request</Text>
      </Pressable>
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
