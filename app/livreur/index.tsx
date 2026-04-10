import { useEffect, useState } from "react";
import { View, Text, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";

type DeliveryStatus = "ASSIGNED" | "PICKED_UP" | "IN_TRANSIT" | "DELIVERED" | "FAILED";

interface Livraison {
  id: string; status: DeliveryStatus; trackingCode: string; assignedAt: string;
  order: {
    shippingAddress: string; shippingCity: string;
    user: { name: string; phone: string };
    items: { quantity: number; product: { name: string } }[];
  };
}

const STATUS_CFG: Record<DeliveryStatus, { label: string; color: string; bg: string; icon: string; next?: DeliveryStatus; nextLabel?: string }> = {
  ASSIGNED:  { label: "Assignée",      color: Colors.gold,    bg: Colors.warningBg, icon: "clipboard-outline",   next: "PICKED_UP",  nextLabel: "Marquer récupérée" },
  PICKED_UP: { label: "Récupérée",     color: Colors.primary, bg: Colors.green,     icon: "checkmark-outline",   next: "IN_TRANSIT", nextLabel: "En livraison" },
  IN_TRANSIT:{ label: "En transit",    color: Colors.accent,  bg: Colors.warningBg, icon: "bicycle-outline",     next: "DELIVERED",  nextLabel: "Marquer livrée" },
  DELIVERED: { label: "Livrée ✓",     color: Colors.success, bg: Colors.successBg, icon: "checkmark-circle",    next: undefined },
  FAILED:    { label: "Échec",         color: Colors.danger,  bg: Colors.dangerBg,  icon: "close-circle-outline", next: undefined },
};

export default function LivreurDashboard() {
  const token = useAuthStore((s) => s.token);
  const [livraisons, setLivraisons] = useState<Livraison[]>([]);
  const [loading, setLoading]       = useState(true);
  const [updating, setUpdating]     = useState<string | null>(null);

  useEffect(() => {
    apiFetch<Livraison[]>("/api/livreur/mobile/livraisons", { token: token ?? undefined })
      .then(setLivraisons)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  async function updateStatus(id: string, status: DeliveryStatus) {
    Alert.alert("Confirmer", `Passer le statut à « ${STATUS_CFG[status].label} » ?`, [
      { text: "Annuler", style: "cancel" },
      {
        text: "Confirmer",
        onPress: async () => {
          setUpdating(id);
          try {
            await apiFetch(`/api/livreur/mobile/livraisons/${id}`, { method: "PATCH", token: token ?? undefined, body: JSON.stringify({ status }) });
            setLivraisons((prev) => prev.map((l) => l.id === id ? { ...l, status } : l));
          } catch (e: any) {
            Alert.alert("Erreur", e.message ?? "Impossible de mettre à jour.");
          } finally {
            setUpdating(null);
          }
        },
      },
    ]);
  }

  const active    = livraisons.filter((l) => !["DELIVERED", "FAILED"].includes(l.status));
  const completed = livraisons.filter((l) => ["DELIVERED", "FAILED"].includes(l.status));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }} edges={["bottom"]}>
      {loading ? (
        <ActivityIndicator color={Colors.primary} style={{ marginTop: 40 }} />
      ) : livraisons.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="bicycle-outline" size={56} color={Colors.textMuted} />
          <Text style={styles.emptyTitle}>Aucune livraison assignée</Text>
        </View>
      ) : (
        <FlatList
          data={[...active, ...completed]}
          keyExtractor={(l) => l.id}
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            active.length > 0 ? (
              <View style={styles.sectionLabel}>
                <Ionicons name="bicycle-outline" size={14} color={Colors.primary} />
                <Text style={styles.sectionLabelText}>{active.length} en cours · {completed.length} terminée(s)</Text>
              </View>
            ) : null
          }
          renderItem={({ item: l }) => {
            const cfg        = STATUS_CFG[l.status];
            const isUpdating = updating === l.id;
            const productLine = l.order.items.map((i) => `${i.quantity}× ${i.product.name}`).join(", ");

            return (
              <View style={[styles.card, l.status === "DELIVERED" && { opacity: 0.7 }]}>
                {/* En-tête */}
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.trackingCode}>#{l.trackingCode ?? l.id.slice(-8).toUpperCase()}</Text>
                    <Text style={styles.clientName}>{l.order.user.name}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: cfg.bg }]}>
                    <Ionicons name={cfg.icon as any} size={12} color={cfg.color} />
                    <Text style={[styles.statusText, { color: cfg.color }]}>{cfg.label}</Text>
                  </View>
                </View>

                {/* Infos livraison */}
                <View style={styles.infoBlock}>
                  <InfoRow icon="cube-outline"     text={productLine} />
                  <InfoRow icon="location-outline" text={`${l.order.shippingAddress}, ${l.order.shippingCity}`} />
                  <InfoRow icon="call-outline"     text={l.order.user.phone ?? "—"} />
                </View>

                {/* Bouton avancer le statut */}
                {cfg.next && !["DELIVERED", "FAILED"].includes(l.status) && (
                  <TouchableOpacity
                    style={[styles.nextBtn, isUpdating && { opacity: 0.6 }]}
                    onPress={() => updateStatus(l.id, cfg.next!)}
                    disabled={isUpdating}
                    activeOpacity={0.8}
                  >
                    {isUpdating
                      ? <ActivityIndicator color="#fff" size="small" />
                      : <>
                          <Ionicons name="arrow-forward-circle-outline" size={16} color="#fff" />
                          <Text style={styles.nextBtnText}>{cfg.nextLabel}</Text>
                        </>
                    }
                  </TouchableOpacity>
                )}
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

function InfoRow({ icon, text }: { icon: string; text: string }) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon as any} size={13} color={Colors.textMuted} />
      <Text style={styles.infoText} numberOfLines={1}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  empty:      { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  emptyTitle: { fontSize: 16, color: Colors.textMuted, fontWeight: "600" },

  sectionLabel:     { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 },
  sectionLabelText: { fontSize: 12, color: Colors.primary, fontWeight: "700" },

  card: {
    backgroundColor: Colors.bgCard, borderRadius: 18, padding: 16,
    borderWidth: 1, borderColor: "rgba(184,134,11,0.1)",
  },
  cardHeader:   { flexDirection: "row", alignItems: "flex-start", marginBottom: 12 },
  trackingCode: { fontSize: 10, color: Colors.textMuted, fontWeight: "700", letterSpacing: 0.5, marginBottom: 2 },
  clientName:   { fontSize: 15, fontWeight: "800", color: Colors.text },
  statusBadge:  { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 100 },
  statusText:   { fontSize: 11, fontWeight: "700" },

  infoBlock:  { gap: 6, marginBottom: 14 },
  infoRow:    { flexDirection: "row", alignItems: "center", gap: 8 },
  infoText:   { fontSize: 12, color: Colors.textMuted, flex: 1 },

  nextBtn:     { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 12 },
  nextBtnText: { color: "#fff", fontSize: 13, fontWeight: "700" },
});
