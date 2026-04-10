import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { useAuthStore } from "@/store/auth";

const SHORTCUTS = [
  { icon: "receipt-outline",   label: "Cotisations",  href: "/dashboard/cotisations", color: Colors.primary },
  { icon: "cube-outline",      label: "Commandes",    href: "/dashboard/orders",      color: Colors.accent },
  { icon: "person-outline",    label: "Mon profil",   href: "/dashboard/profile",     color: Colors.gold },
  { icon: "wallet-outline",    label: "Portefeuille", href: "/dashboard/profile",     color: Colors.success },
];

export default function DashboardHome() {
  const router = useRouter();
  const user   = useAuthStore((s) => s.user);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }} edges={["bottom"]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Greeting */}
        <View style={styles.greeting}>
          <Text style={styles.greetSub}>Bonjour 👋</Text>
          <Text style={styles.greetName}>{user?.name ?? "—"}</Text>
        </View>

        {/* Raccourcis */}
        <View style={styles.grid}>
          {SHORTCUTS.map((s, i) => (
            <TouchableOpacity
              key={i}
              style={styles.card}
              onPress={() => router.push(s.href as any)}
              activeOpacity={0.8}
            >
              <View style={[styles.cardIcon, { backgroundColor: s.color + "18" }]}>
                <Ionicons name={s.icon as any} size={26} color={s.color} />
              </View>
              <Text style={styles.cardLabel}>{s.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  greeting: { padding: 24, paddingBottom: 16 },
  greetSub:  { fontSize: 14, color: Colors.textMuted },
  greetName: { fontSize: 26, fontWeight: "900", color: Colors.text, marginTop: 4 },
  grid: {
    flexDirection: "row", flexWrap: "wrap", gap: 14,
    paddingHorizontal: 20, paddingTop: 8,
  },
  card: {
    width: "46%",
    backgroundColor: Colors.bgCard,
    borderRadius: 18, padding: 20,
    alignItems: "center", gap: 12,
    borderWidth: 1, borderColor: "rgba(184,134,11,0.1)",
  },
  cardIcon:  { width: 52, height: 52, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  cardLabel: { fontSize: 13, fontWeight: "700", color: Colors.text, textAlign: "center" },
});
