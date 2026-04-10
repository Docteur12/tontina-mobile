import { useEffect, useState } from "react";
import {
  View, Text, ScrollView, StyleSheet, ActivityIndicator, TouchableOpacity, Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/constants/colors";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { formatPrice } from "@/lib/utils";

interface Echeance {
  id: string; numero: number; montant: number;
  dueDate: string; status: "PENDING" | "PAID" | "LATE" | "FAILED"; paidAt?: string;
}
interface Cotisation {
  id: string; status: string; totalAmount: number; totalWithFees: number;
  monthlyAmount: number; numberOfMonths: number; remainingAmount: number;
  interestRate: number; interestAmount: number; createdAt: string; endDate: string;
  echeances: Echeance[];
  order: { id: string; shippingAddress: string; shippingCity: string; items: { quantity: number; unitPrice: number; product: { name: string; slug: string } }[] };
}

const ECH_CFG: Record<string, { color: string; bg: string; icon: string; label: string }> = {
  PENDING: { color: Colors.textMuted, bg: "#f3f4f6",   icon: "ellipse-outline",          label: "À venir" },
  PAID:    { color: Colors.success,   bg: Colors.successBg, icon: "checkmark-circle",    label: "Payée" },
  LATE:    { color: Colors.warning,   bg: Colors.warningBg, icon: "warning-outline",     label: "En retard" },
  FAILED:  { color: Colors.danger,    bg: Colors.dangerBg,  icon: "close-circle-outline", label: "Échouée" },
};

export default function CotisationDetailScreen() {
  const { id }  = useLocalSearchParams<{ id: string }>();
  const token   = useAuthStore((s) => s.token);
  const router  = useRouter();

  const [cotisation, setCotisation] = useState<Cotisation | null>(null);
  const [loading, setLoading]       = useState(true);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    apiFetch<Cotisation>(`/api/cotisation/mobile/${id}`, { token: token ?? undefined })
      .then(setCotisation)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  async function handleCancel() {
    Alert.alert(
      "Annuler la cotisation",
      "Une pénalité de 10% sera déduite des montants payés. Cette action est irréversible.",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Confirmer", style: "destructive",
          onPress: async () => {
            setCancelling(true);
            try {
              await apiFetch(`/api/cotisation/${id}/cancel`, { method: "POST", token: token ?? undefined });
              router.back();
            } catch (e: any) {
              Alert.alert("Erreur", e.message ?? "Impossible d'annuler.");
            } finally {
              setCancelling(false);
            }
          },
        },
      ]
    );
  }

  if (loading) return <View style={styles.center}><ActivityIndicator color={Colors.primary} size="large" /></View>;
  if (!cotisation) return <View style={styles.center}><Text style={styles.notFound}>Cotisation introuvable</Text></View>;

  const paidCount = cotisation.echeances.filter((e) => e.status === "PAID").length;
  const progress  = cotisation.echeances.length > 0 ? paidCount / cotisation.echeances.length : 0;
  const nextDue   = cotisation.echeances.find((e) => e.status === "PENDING" || e.status === "LATE");

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }} edges={["bottom"]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 40 }}>

        {/* ── Progression ── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Progression</Text>
          <View style={styles.progressRow}>
            <Text style={styles.progressLabel}>{paidCount} / {cotisation.echeances.length} mensualités</Text>
            <Text style={styles.progressPct}>{Math.round(progress * 100)}%</Text>
          </View>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
          </View>
          {nextDue && (
            <View style={styles.nextDueRow}>
              <Ionicons name="calendar-outline" size={14} color={Colors.accent} />
              <Text style={styles.nextDueText}>
                Prochaine échéance : {formatPrice(nextDue.montant)} le {new Date(nextDue.dueDate).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}
              </Text>
            </View>
          )}
        </View>

        {/* ── Résumé financier ── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Détails financiers</Text>
          <FinRow label="Montant initial"    value={formatPrice(cotisation.totalAmount)} />
          <FinRow label={`Intérêts (${cotisation.interestRate}%)`} value={formatPrice(cotisation.interestAmount)} />
          <FinRow label="Total avec frais"   value={formatPrice(cotisation.totalWithFees)} bold />
          <FinRow label="Mensualité"         value={formatPrice(cotisation.monthlyAmount)} />
          <View style={styles.divider} />
          <FinRow label="Restant à payer"    value={formatPrice(cotisation.remainingAmount)} accent />
        </View>

        {/* ── Articles commandés ── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Articles</Text>
          {cotisation.order?.items?.map((item, i) => (
            <View key={i} style={styles.articleRow}>
              <Text style={styles.articleName} numberOfLines={1}>{item.product.name}</Text>
              <Text style={styles.articleMeta}>×{item.quantity} · {formatPrice(item.unitPrice)}</Text>
            </View>
          ))}
          <View style={styles.addressRow}>
            <Ionicons name="location-outline" size={14} color={Colors.textMuted} />
            <Text style={styles.addressText}>
              {cotisation.order?.shippingAddress}, {cotisation.order?.shippingCity}
            </Text>
          </View>
        </View>

        {/* ── Timeline échéances ── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Échéances</Text>
          {cotisation.echeances.map((e, i) => {
            const cfg      = ECH_CFG[e.status] ?? ECH_CFG.PENDING;
            const isLast   = i === cotisation.echeances.length - 1;
            return (
              <View key={e.id} style={styles.echRow}>
                {/* Ligne verticale */}
                <View style={styles.echLine}>
                  <View style={[styles.echDot, { backgroundColor: cfg.color }]}>
                    <Ionicons name={cfg.icon as any} size={10} color="#fff" />
                  </View>
                  {!isLast && <View style={styles.echConnector} />}
                </View>
                {/* Contenu */}
                <View style={[styles.echContent, { marginBottom: isLast ? 0 : 12 }]}>
                  <View style={styles.echHeader}>
                    <Text style={styles.echNum}>Mensualité {e.numero}</Text>
                    <View style={[styles.echBadge, { backgroundColor: cfg.bg }]}>
                      <Text style={[styles.echBadgeText, { color: cfg.color }]}>{cfg.label}</Text>
                    </View>
                  </View>
                  <Text style={styles.echDate}>
                    {new Date(e.dueDate).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
                  </Text>
                  <Text style={styles.echAmount}>{formatPrice(e.montant)}</Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* ── Annulation ── */}
        {(cotisation.status === "ACTIVE" || cotisation.status === "OVERDUE") && (
          <TouchableOpacity
            style={[styles.cancelBtn, cancelling && { opacity: 0.6 }]}
            onPress={handleCancel}
            disabled={cancelling}
          >
            <Ionicons name="close-circle-outline" size={18} color={Colors.danger} />
            <Text style={styles.cancelBtnText}>Annuler la cotisation (pénalité 10%)</Text>
          </TouchableOpacity>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

function FinRow({ label, value, bold, accent }: { label: string; value: string; bold?: boolean; accent?: boolean }) {
  return (
    <View style={styles.finRow}>
      <Text style={[styles.finLabel, bold && { fontWeight: "800", color: Colors.text }]}>{label}</Text>
      <Text style={[styles.finValue, bold && { fontWeight: "900" }, accent && { color: Colors.accent }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center:      { flex: 1, alignItems: "center", justifyContent: "center" },
  notFound:    { fontSize: 16, color: Colors.textMuted },
  card:        { backgroundColor: Colors.bgCard, borderRadius: 18, padding: 16, borderWidth: 1, borderColor: "rgba(184,134,11,0.1)" },
  cardTitle:   { fontSize: 14, fontWeight: "800", color: Colors.text, marginBottom: 14 },

  progressRow:  { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  progressLabel:{ fontSize: 13, color: Colors.textMuted },
  progressPct:  { fontSize: 13, fontWeight: "800", color: Colors.primary },
  progressBar:  { height: 10, backgroundColor: "rgba(184,134,11,0.15)", borderRadius: 5, overflow: "hidden", marginBottom: 12 },
  progressFill: { height: "100%", backgroundColor: Colors.primary, borderRadius: 5 },
  nextDueRow:   { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
  nextDueText:  { fontSize: 12, color: Colors.accent, fontWeight: "600" },

  finRow:      { flexDirection: "row", justifyContent: "space-between", marginBottom: 10 },
  finLabel:    { fontSize: 13, color: Colors.textMuted },
  finValue:    { fontSize: 13, fontWeight: "700", color: Colors.text },
  divider:     { height: 1, backgroundColor: "rgba(184,134,11,0.1)", marginVertical: 8 },

  articleRow:   { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  articleName:  { flex: 1, fontSize: 13, fontWeight: "700", color: Colors.text },
  articleMeta:  { fontSize: 12, color: Colors.textMuted },
  addressRow:   { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 },
  addressText:  { fontSize: 12, color: Colors.textMuted },

  echRow:       { flexDirection: "row", gap: 12 },
  echLine:      { alignItems: "center", width: 24 },
  echDot:       { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  echConnector: { width: 2, flex: 1, backgroundColor: "rgba(184,134,11,0.15)", marginVertical: 4 },
  echContent:   { flex: 1 },
  echHeader:    { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 2 },
  echNum:       { fontSize: 13, fontWeight: "700", color: Colors.text },
  echBadge:     { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 100 },
  echBadgeText: { fontSize: 10, fontWeight: "700" },
  echDate:      { fontSize: 11, color: Colors.textMuted },
  echAmount:    { fontSize: 14, fontWeight: "800", color: Colors.primary, marginTop: 2 },

  cancelBtn:     { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: Colors.dangerBg, borderRadius: 14, padding: 14 },
  cancelBtnText: { fontSize: 13, fontWeight: "700", color: Colors.danger },
});
