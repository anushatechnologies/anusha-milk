import { useState } from "react";
import { View, Text, Pressable, FlatList, StyleSheet } from "react-native";

const INITIAL_TASKS = [
  { id: "1", title: "Morning Shift Raw Milk Intake & QC", shift: "MORNING", done: false },
  { id: "2", title: "Log Silo 1 & Silo 2 Chilling Temperatures", shift: "MORNING", done: true },
  { id: "3", title: "Curd Incubation pH Check (Batch BCH-01)", shift: "MORNING", done: false },
  { id: "4", title: "Evening Dispatch Vehicle Batch Scan", shift: "EVENING", done: false },
];

export default function StaffTasksScreen() {
  const [tasks, setTasks] = useState(INITIAL_TASKS);

  function toggleTask(id: string) {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={tasks}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        renderItem={({ item }) => (
          <Pressable style={styles.card} onPress={() => toggleTask(item.id)}>
            <Text style={[styles.title, item.done && styles.done]}>{item.title}</Text>
            <Text style={styles.meta}>
              {item.shift} · {item.done ? "Completed" : "Pending"}
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7F9F7" },
  card: { backgroundColor: "#FFFFFF", borderRadius: 10, padding: 14, borderWidth: 1, borderColor: "#DCE5DF" },
  title: { fontSize: 14, fontWeight: "600", color: "#25352D" },
  done: { textDecorationLine: "line-through", color: "#5B6E64" },
  meta: { fontSize: 12, color: "#137C55", marginTop: 4 },
});
