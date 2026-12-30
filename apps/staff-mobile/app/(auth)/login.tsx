import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, Alert } from "react-native";
import { useRouter } from "expo-router";
import { apiRequest, saveTokens } from "@/lib/api";

export default function StaffLoginScreen() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("9800000001");
  const [password, setPassword] = useState("DairyFlow@2026");
  const [loading, setLoading] = useState(false);

  async function onLogin() {
    setLoading(true);
    try {
      const data = await apiRequest<{
        accessToken: string;
        refreshToken: string;
        user: { fullName: string };
      }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ identifier, password, appType: "STAFF_MOBILE" }),
      });
      await saveTokens(data.accessToken, data.refreshToken);
      router.replace("/(tabs)/dashboard");
    } catch (err) {
      Alert.alert("Login Failed", err instanceof Error ? err.message : "Invalid credentials");
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.brand}>DairyFlow AI · Staff</Text>
        <Text style={styles.subtitle}>Plant Operations &amp; Field Collection</Text>

        <Text style={styles.label}>Phone or Email</Text>
        <TextInput
          style={styles.input}
          value={identifier}
          onChangeText={setIdentifier}
          autoCapitalize="none"
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <Pressable style={styles.button} onPress={onLogin} disabled={loading}>
          <Text style={styles.buttonText}>{loading ? "Signing in..." : "Sign In"}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F9F7", justifyContent: "center", padding: 20 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 12, padding: 24, borderWidth: 1, borderColor: "#DCE5DF" },
  brand: { fontSize: 22, fontWeight: "700", color: "#137C55" },
  subtitle: { fontSize: 13, color: "#5B6E64", marginBottom: 20, marginTop: 4 },
  label: { fontSize: 12, fontWeight: "600", color: "#25352D", marginBottom: 6, marginTop: 10 },
  input: { borderWidth: 1, borderColor: "#DCE5DF", borderRadius: 8, padding: 10, fontSize: 14, color: "#25352D" },
  button: { backgroundColor: "#137C55", borderRadius: 8, padding: 13, alignItems: "center", marginTop: 20 },
  buttonText: { color: "#FFFFFF", fontWeight: "600", fontSize: 15 },
});
