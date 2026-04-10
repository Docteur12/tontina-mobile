import { View, Text, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";

export default function AdminProducts() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }} edges={["bottom"]}>
      <View style={styles.placeholder}>
        <Ionicons name="storefront-outline" size={56} color={Colors.textMuted} />
        <Text style={styles.title}>Produits</Text>
        <Text style={styles.sub}>Gestion produits admin — étape 7</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  placeholder: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 32 },
  title:       { fontSize: 18, fontWeight: "800", color: Colors.text },
  sub:         { fontSize: 13, color: Colors.textMuted, textAlign: "center" },
});
