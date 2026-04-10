import { useEffect, useState } from "react";
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { formatPrice } from "@/lib/utils";

type CotisStatus = "ACTIVE" | "COMPLETED" | "CANCELLED" | "OVERDUE";

interface Echeance { id: string; numero: number; montant: number; dueDate: string; status: string; }
interface Cotisation {
  id: string; status: CotisStatus; totalAmount: number; totalWithFees: number;
  monthlyAmount: number; numberOfMonths: number; remainingAmount: number;
  interestRate: number; createdAt: string; endDate: string;
  echeances: Echeance[];
  order: { items: { product: { name: string } }[] };
}

const STATUS_CFG: Record<CotisStatus, { label: string; color: string; bg: string; icon: string }> = {
  ACTIVE:    { label: "En cours",   color: Colors.primary, bg: Colors.green,      icon: "time-outline" },
  COMPLETED: { label: "Terminée",   color: Colors.success, bg: Colors.successBg,  icon: "checkmark-circle-outline" },
  CANCELLED: { label: "Annulée",    color: Colors.danger,  bg: Colors.dangerBg,   icon: "close-circle-outline" },
  OVERDUE:   { label: "En retard",  color: Colors.warning, bg: Colors.warningBg,  icon: "warning-outline" },
};

export default function CotisationsScreen() {
  const router = useRouter();
  const token  = useAuthStore((s) => s.token);

  const [cotisations, setCotisations] = useState<Cotisation[]>([]);
  const [loading, setLoading]         = useState(true);

  useEffect(() => {
    apiFetch<Cotisation[]>("/api/cotisation/mobile", { token: token ?? undefined })
      .then(setCotisations)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }} edges={["bottom"]}>
      {loading ? (
        <ActivityIndicator color={Colors.primary} style={{ marginTop: 40 }} />
      ) : cotisations.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="receipt-outline" size={52} color={Colors.textMuted} />
          <Text style={styles.emptyTitle}>Aucune cotisation</Text>
          <Text style={styles.emptySub}>Commandez un article avec cotisation pour commencer.</Text>
          <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push("/(tabs)/products" as any)}>
            <Text style={styles.emptyBtnText}>Voir le catalogue</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={cotisations}
          keyExtractor={(c) => c.id}
          contentContainerStyle={{ padding: 16, gap: 12 }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item: c }) => {
            const cfg        = STATUS_CFG[c.status] ?? STATUS_CFG.ACTIVE;
            const paidCount  = c.echeances.filter((e) => e.status === "PAID").length;
            const progress   = c.echeances.length > 0 ? paidCount / c.echeances.length : 0;
            const productName = c.order?.items?.[0]?.product?.name ?? "Produit";

            return (
              <TouchableOpacity
                style={styles.card}
                onPress={() => router.push(`/dashboard/cotisations/${c.id}` as any)}
                activeOpacity={0.85}
              >
                {/* En-tête */}
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.productName} numberOfLines={1}>{productName}</Text>
                    <Text style={styles.cardId}>#{c.id.slice(-8).toUpperCase()}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: cfg.bg }]}>
                    <Ionicons name={cfg.icon as any} size={12} color={cfg.color} />
                    <Text style={[styles.statusText, { color: cfg.color }]}>{cfg.label}</Text>
                  </View>
                </View>

                {/* Progression */}
                <View style={styles.progressSection}>
                  <View style={styles.progressRow}>
                    <Text style={styles.progressLabel}>{paidCount}/{c.echeances.length} mensualités payées</Text>
                    <Text style={styles.progressPct}>{Math.round(progress * 100)}%</Text>
                  </View>
                  <View style={styles.progressBar}>
                    <View style={[styles.progressFill, { width: `${progress * 100}%`, backgroundColor: cfg.color }]} />
                  </View>
                </View>

                {/* Montants */}
                <View style={styles.amountsRow}>
                  <AmountBox label="Mensualité"  value={formatPrice(c.monthlyAmount)} />
                  <AmountBox label="Restant"      value={formatPrice(c.remainingAmount)} highlight />
                  <AmountBox label="Total"        value={formatPrice(c.totalWithFees)} />
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

function AmountBox({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <View style={styles.amountBox}>
      <Text style={styles.amountLabel}>{label}</Text>
      <Text style={[styles.amountValue, highlight && { color: Colors.accent }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  empty:        { flex: 1, alignItems: "center", justifyContent: "center", gap: 10, padding: 32 },
  emptyTitle:   { fontSize: 18, fontWeight: "800", color: Colors.text },
  emptySub:     { fontSize: 13, color: Colors.textMuted, textAlign: "center" },
  emptyBtn:     { backgroundColor: Colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 14, marginTop: 8 },
  emptyBtnText: { color: "#fff", fontWeight: "700", fontSize: 14 },

  card: {
    backgroundColor: Colors.bgCard, borderRadius: 18, padding: 16,
    borderWidth: 1, borderColor: "rgba(184,134,11,0.12)",
  },
  cardHeader:  { flexDirection: "row", alignItems: "flex-start", marginBottom: 14 },
  productName: { fontSize: 14, fontWeight: "800", color: Colors.text },
  cardId:      { fontSize: 11, color: Colors.textMuted, marginTop: 2 },
  statusBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 100 },
  statusText:  { fontSize: 11, fontWeight: "700" },

  progressSection: { marginBottom: 14 },
  progressRow:     { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  progressLabel:   { fontSize: 11, color: Colors.textMuted },
  progressPct:     { fontSize: 11, fontWeight: "700", color: Colors.textLight },
  progressBar:     { height: 6, backgroundColor: "rgba(184,134,11,0.15)", borderRadius: 3, overflow: "hidden" },
  progressFill:    { height: "100%", borderRadius: 3 },

  amountsRow: { flexDirection: "row" },
  amountBox:  { flex: 1, alignItems: "center" },
  amountLabel:{ fontSize: 9, color: Colors.textMuted, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 2 },
  amountValue:{ fontSize: 13, fontWeight: "800", color: Colors.text },
});
