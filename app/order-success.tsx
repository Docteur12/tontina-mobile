import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { formatPrice } from "@/lib/utils";

export default function OrderSuccessScreen() {
  const router = useRouter();
  const { orderId, type, cotisationId, monthlyAmount, totalWithFees } =
    useLocalSearchParams<{
      orderId: string; type: string;
      cotisationId: string; monthlyAmount: string; totalWithFees: string;
    }>();

  const isCotisation = type === "cotisation";
  const monthly      = Number(monthlyAmount);
  const total        = Number(totalWithFees);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>
      <View style={styles.container}>

        {/* Icône succès */}
        <View style={styles.iconBox}>
          <Ionicons name="checkmark-circle" size={72} color={Colors.primary} />
        </View>

        <Text style={styles.title}>Commande confirmée !</Text>
        <Text style={styles.orderId}>#{orderId?.slice(-8).toUpperCase()}</Text>

        {/* Résumé selon le type */}
        {isCotisation ? (
          <View style={styles.card}>
            <InfoRow icon="calendar-outline" label="Type"       value="Cotisation mensuelle" />
            <InfoRow icon="cash-outline"     label="Mensualité" value={formatPrice(monthly)} />
            <InfoRow icon="receipt-outline"  label="Total"      value={formatPrice(total)} />
            <View style={styles.divider} />
            <View style={styles.cotisNote}>
              <Ionicons name="information-circle-outline" size={14} color={Colors.gold} />
              <Text style={styles.cotisNoteText}>
                Vous recevrez vos échéances par SMS et notification. La livraison sera effectuée après votre dernière mensualité.
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.card}>
            <InfoRow icon="flash-outline"         label="Type"      value="Paiement immédiat" />
            <InfoRow icon="phone-portrait-outline" label="Paiement" value="MTN MoMo / Orange Money" />
            <View style={styles.divider} />
            <View style={styles.cotisNote}>
              <Ionicons name="information-circle-outline" size={14} color={Colors.gold} />
              <Text style={styles.cotisNoteText}>
                Vous recevrez les instructions de paiement par SMS dans quelques instants.
              </Text>
            </View>
          </View>
        )}

        {/* Actions */}
        <View style={styles.actions}>
          {isCotisation && (
            <TouchableOpacity
              style={styles.btnPrimary}
              onPress={() => router.replace("/dashboard/cotisations" as any)}
            >
              <Ionicons name="receipt-outline" size={18} color="#fff" />
              <Text style={styles.btnPrimaryText}>Voir mes cotisations</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={isCotisation ? styles.btnSecondary : styles.btnPrimary}
            onPress={() => router.replace("/(tabs)" as any)}
          >
            <Ionicons name="home-outline" size={18} color={isCotisation ? Colors.primary : "#fff"} />
            <Text style={isCotisation ? styles.btnSecondaryText : styles.btnPrimaryText}>
              Retour à l'accueil
            </Text>
          </TouchableOpacity>
        </View>

      </View>
    </SafeAreaView>
  );
}

function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <Ionicons name={icon as any} size={16} color={Colors.primary} />
      </View>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  iconBox:   { marginBottom: 20 },
  title:     { fontSize: 26, fontWeight: "900", color: Colors.text, marginBottom: 6, textAlign: "center" },
  orderId:   { fontSize: 13, color: Colors.textMuted, fontWeight: "700", marginBottom: 28, letterSpacing: 1 },

  card: {
    width: "100%",
    backgroundColor: Colors.bgCard,
    borderRadius: 20, padding: 18,
    borderWidth: 1, borderColor: "rgba(184,134,11,0.12)",
    marginBottom: 24,
  },
  infoRow:    { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14 },
  infoIcon:   { width: 32, height: 32, borderRadius: 8, backgroundColor: Colors.green, alignItems: "center", justifyContent: "center" },
  infoLabel:  { flex: 1, fontSize: 13, color: Colors.textMuted },
  infoValue:  { fontSize: 14, fontWeight: "800", color: Colors.text },
  divider:    { height: 1, backgroundColor: "rgba(184,134,11,0.1)", marginVertical: 10 },
  cotisNote:  { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  cotisNoteText: { flex: 1, fontSize: 12, color: Colors.warning, lineHeight: 17 },

  actions:         { width: "100%", gap: 12 },
  btnPrimary: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
    backgroundColor: Colors.primary, borderRadius: 16, paddingVertical: 16,
  },
  btnPrimaryText:   { color: "#fff", fontSize: 15, fontWeight: "800" },
  btnSecondary: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
    backgroundColor: Colors.green, borderRadius: 16, paddingVertical: 16,
    borderWidth: 1, borderColor: Colors.primary + "40",
  },
  btnSecondaryText: { color: Colors.primary, fontSize: 15, fontWeight: "700" },
});
