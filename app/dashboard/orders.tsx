import { useEffect, useState } from "react";
import { View, Text, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { formatPrice } from "@/lib/utils";

type OrderStatus = "PENDING" | "CONFIRMED" | "SHIPPED" | "DELIVERED" | "CANCELLED";

interface Order {
  id: string; status: OrderStatus; totalAmount: number;
  paymentMethod: string; shippingCity: string; createdAt: string;
  items: { quantity: number; subtotal: number; product: { name: string } }[];
  cotisation?: { status: string; monthlyAmount: number; numberOfMonths: number } | null;
}

const STATUS_CFG: Record<OrderStatus, { label: string; color: string; bg: string; icon: string }> = {
  PENDING:   { label: "En attente",  color: Colors.warning, bg: Colors.warningBg, icon: "time-outline" },
  CONFIRMED: { label: "Confirmée",   color: Colors.primary, bg: Colors.green,     icon: "checkmark-circle-outline" },
  SHIPPED:   { label: "Expédiée",    color: Colors.gold,    bg: Colors.warningBg, icon: "bicycle-outline" },
  DELIVERED: { label: "Livrée",      color: Colors.success, bg: Colors.successBg, icon: "checkmark-done-outline" },
  CANCELLED: { label: "Annulée",     color: Colors.danger,  bg: Colors.dangerBg,  icon: "close-circle-outline" },
};

export default function OrdersScreen() {
  const token = useAuthStore((s) => s.token);
  const [orders, setOrders]   = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<Order[]>("/api/orders/mobile", { token: token ?? undefined })
      .then(setOrders)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }} edges={["bottom"]}>
      {loading ? (
        <ActivityIndicator color={Colors.primary} style={{ marginTop: 40 }} />
      ) : orders.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="cube-outline" size={52} color={Colors.textMuted} />
          <Text style={styles.emptyTitle}>Aucune commande</Text>
          <Text style={styles.emptySub}>Vos commandes apparaîtront ici.</Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(o) => o.id}
          contentContainerStyle={{ padding: 16, gap: 12 }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item: o }) => {
            const cfg         = STATUS_CFG[o.status] ?? STATUS_CFG.PENDING;
            const firstName   = o.items[0]?.product?.name ?? "Produit";
            const itemCount   = o.items.reduce((s, i) => s + i.quantity, 0);
            const isCotis     = o.paymentMethod === "cotisation";

            return (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.orderId}>#{o.id.slice(-8).toUpperCase()}</Text>
                    <Text style={styles.productName} numberOfLines={1}>
                      {firstName}{itemCount > 1 ? ` +${itemCount - 1} article${itemCount > 2 ? "s" : ""}` : ""}
                    </Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: cfg.bg }]}>
                    <Ionicons name={cfg.icon as any} size={12} color={cfg.color} />
                    <Text style={[styles.statusText, { color: cfg.color }]}>{cfg.label}</Text>
                  </View>
                </View>

                <View style={styles.cardFooter}>
                  <View style={styles.metaRow}>
                    <Ionicons name={isCotis ? "calendar-outline" : "flash-outline"} size={13} color={Colors.textMuted} />
                    <Text style={styles.metaText}>
                      {isCotis && o.cotisation
                        ? `Cotisation · ${formatPrice(o.cotisation.monthlyAmount)}/mois · ${o.cotisation.numberOfMonths} mois`
                        : "Paiement immédiat"}
                    </Text>
                  </View>
                  <View style={styles.metaRow}>
                    <Ionicons name="location-outline" size={13} color={Colors.textMuted} />
                    <Text style={styles.metaText}>{o.shippingCity}</Text>
                  </View>
                  <View style={styles.metaRow}>
                    <Ionicons name="calendar-outline" size={13} color={Colors.textMuted} />
                    <Text style={styles.metaText}>
                      {new Date(o.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                    </Text>
                  </View>
                </View>

                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Total</Text>
                  <Text style={styles.totalValue}>{formatPrice(o.totalAmount)}</Text>
                </View>
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  empty:        { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
  emptyTitle:   { fontSize: 18, fontWeight: "800", color: Colors.text },
  emptySub:     { fontSize: 13, color: Colors.textMuted },
  card: {
    backgroundColor: Colors.bgCard, borderRadius: 18, padding: 16,
    borderWidth: 1, borderColor: "rgba(184,134,11,0.1)",
  },
  cardHeader:   { flexDirection: "row", alignItems: "flex-start", marginBottom: 12 },
  orderId:      { fontSize: 10, color: Colors.textMuted, fontWeight: "700", letterSpacing: 0.5, marginBottom: 2 },
  productName:  { fontSize: 14, fontWeight: "800", color: Colors.text },
  statusBadge:  { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 100 },
  statusText:   { fontSize: 11, fontWeight: "700" },
  cardFooter:   { gap: 6, marginBottom: 12 },
  metaRow:      { flexDirection: "row", alignItems: "center", gap: 6 },
  metaText:     { fontSize: 12, color: Colors.textMuted },
  totalRow:     { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderTopWidth: 1, borderTopColor: "rgba(184,134,11,0.08)", paddingTop: 12 },
  totalLabel:   { fontSize: 13, color: Colors.textMuted },
  totalValue:   { fontSize: 17, fontWeight: "900", color: Colors.accent },
});
