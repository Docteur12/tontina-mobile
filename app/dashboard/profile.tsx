import { View, Text, StyleSheet, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/constants/colors";
import { useAuthStore } from "@/store/auth";

export default function ProfileEditScreen() {
  const user = useAuthStore((s) => s.user);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }} edges={["bottom"]}>
      <ScrollView contentContainerStyle={{ padding: 24 }}>
        <View style={styles.avatarBox}>
          <View style={styles.avatar}>
            <Text style={{ fontSize: 40 }}>👤</Text>
          </View>
          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.email}>{user?.email}</Text>
        </View>

        <View style={styles.section}>
          <Row label="Nom"   value={user?.name ?? "—"} />
          <Row label="Email" value={user?.email ?? "—"} />
          <Row label="Rôle"  value={user?.role ?? "—"} />
        </View>

        {/* Modification profil — étape 6 */}
        <Text style={styles.hint}>✏️ Modification disponible à l'étape 6</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatarBox: { alignItems: "center", marginBottom: 32 },
  avatar: {
    width: 90, height: 90, borderRadius: 45,
    backgroundColor: Colors.green,
    alignItems: "center", justifyContent: "center",
    marginBottom: 12,
    borderWidth: 3, borderColor: Colors.primary,
  },
  name:  { fontSize: 20, fontWeight: "800", color: Colors.text },
  email: { fontSize: 13, color: Colors.textMuted, marginTop: 4 },
  section: {
    backgroundColor: Colors.bgCard,
    borderRadius: 18, overflow: "hidden",
    borderWidth: 1, borderColor: "rgba(184,134,11,0.1)",
  },
  row: {
    flexDirection: "row", justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1, borderBottomColor: "rgba(184,134,11,0.07)",
  },
  rowLabel: { fontSize: 13, color: Colors.textMuted, fontWeight: "600" },
  rowValue: { fontSize: 13, color: Colors.text, fontWeight: "700" },
  hint: { textAlign: "center", marginTop: 24, color: Colors.textMuted, fontSize: 12 },
});
