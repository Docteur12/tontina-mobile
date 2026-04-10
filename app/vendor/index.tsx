import { useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, ActivityIndicator, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { formatPrice } from "@/lib/utils";

interface VendorData {
  vendor: { shopName: string; isApproved: boolean; commissionRate: number };
  stats:  { totalProducts: number; activeProducts: number; totalSales: number; confirmedSales: number; netEarnings: number; commission: number };
  recentOrders: { id: string; status: string; totalAmount: number; createdAt: string }[];
}

export default function VendorDashboard() {
  const router = useRouter();
  const token  = useAuthStore((s) => s.token);
  const [data,    setData]    = useState<VendorData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState("");

  useEffect(() => {
    apiFetch<VendorData>("/api/vendor/mobile/stats", { token: token ?? undefined })
      .then(setData)
      .catch((e) => setError(e.message ?? "Erreur"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <View style={styles.center}><ActivityIndicator color={Colors.primary} size="large" /></View>;
  if (error || !data) return (
    <View style={styles.center}>
      <Ionicons name="warning-outline" size={40} color={Colors.danger} />
      <Text style={styles.errorText}>{error || "Boutique introuvable"}</Text>
    </View>
  );

  const { vendor, stats, recentOrders } = data;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }} edges={["bottom"]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 40 }}>

        {/* En-tête boutique */}
        <View style={styles.shopHeader}>
          <View style={styles.shopIcon}>
            <Ionicons name="storefront-outline" size={28} color={Colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.shopName}>{vendor.shopName}</Text>
            <View style={[styles.approvedBadge, { backgroundColor: vendor.isApproved ? Colors.successBg : Colors.warningBg }]}>
              <Ionicons name={vendor.isApproved ? "checkmark-circle" : "time-outline"} size={12} color={vendor.isApproved ? Colors.success : Colors.warning} />
              <Text style={[styles.approvedText, { color: vendor.isApproved ? Colors.success : Colors.warning }]}>
                {vendor.isApproved ? "Boutique approuvée" : "En attente d'approbation"}
              </Text>
            </View>
          </View>
        </View>

        {/* Stats financières */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Chiffre d'affaires</Text>
          <View style={styles.statsGrid}>
            <StatBox label="Ventes totales"    value={formatPrice(stats.totalSales)}     icon="trending-up-outline" color={Colors.primary} />
            <StatBox label="Ventes confirmées" value={formatPrice(stats.confirmedSales)} icon="checkmark-circle-outline" color={Colors.success} />
            <StatBox label="Mes gains nets"    value={formatPrice(stats.netEarnings)}    icon="wallet-outline" color={Colors.gold} />
            <StatBox label={`Commission (${vendor.commissionRate}%)`} value={formatPrice(stats.commission)} icon="pie-chart-outline" color={Colors.accent} />
          </View>
        </View>

        {/* Stats produits */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>Mes produits</Text>
            <TouchableOpacity onPress={() => router.push("/vendor/products" as any)}>
              <Text style={styles.seeAll}>Voir tout →</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.prodStats}>
            <View style={styles.prodStatItem}>
              <Text style={styles.prodStatNum}>{stats.totalProducts}</Text>
              <Text style={styles.prodStatLabel}>Total</Text>
            </View>
            <View style={[styles.prodStatItem, styles.prodStatBorder]}>
              <Text style={[styles.prodStatNum, { color: Colors.success }]}>{stats.activeProducts}</Text>
              <Text style={styles.prodStatLabel}>Actifs</Text>
            </View>
            <View style={[styles.prodStatItem, styles.prodStatBorder]}>
              <Text style={[styles.prodStatNum, { color: Colors.danger }]}>{stats.totalProducts - stats.activeProducts}</Text>
              <Text style={styles.prodStatLabel}>Inactifs</Text>
            </View>
          </View>
        </View>

        {/* Commandes récentes */}
        {recentOrders.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Commandes récentes</Text>
            {recentOrders.map((o) => (
              <View key={o.id} style={styles.orderRow}>
                <Text style={styles.orderIdText}>#{o.id.slice(-6).toUpperCase()}</Text>
                <Text style={styles.orderStatus}>{o.status}</Text>
                <Text style={styles.orderAmount}>{formatPrice(o.totalAmount)}</Text>
              </View>
            ))}
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

function StatBox({ label, value, icon, color }: { label: string; value: string; icon: string; color: string }) {
  return (
    <View style={styles.statBox}>
      <View style={[styles.statIcon, { backgroundColor: color + "18" }]}>
        <Ionicons name={icon as any} size={18} color={color} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center:     { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  errorText:  { fontSize: 14, color: Colors.danger, fontWeight: "600" },

  shopHeader:   { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: Colors.bgCard, borderRadius: 18, padding: 16, borderWidth: 1, borderColor: "rgba(184,134,11,0.1)" },
  shopIcon:     { width: 56, height: 56, borderRadius: 14, backgroundColor: Colors.green, alignItems: "center", justifyContent: "center" },
  shopName:     { fontSize: 18, fontWeight: "900", color: Colors.text, marginBottom: 6 },
  approvedBadge:{ flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 100, alignSelf: "flex-start" },
  approvedText: { fontSize: 11, fontWeight: "700" },

  card:         { backgroundColor: Colors.bgCard, borderRadius: 18, padding: 16, borderWidth: 1, borderColor: "rgba(184,134,11,0.1)" },
  cardHeaderRow:{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  cardTitle:    { fontSize: 14, fontWeight: "800", color: Colors.text, marginBottom: 14 },
  seeAll:       { fontSize: 12, fontWeight: "700", color: Colors.primary },

  statsGrid:    { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  statBox:      { width: "47%", backgroundColor: Colors.bg, borderRadius: 14, padding: 14, gap: 6 },
  statIcon:     { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  statValue:    { fontSize: 16, fontWeight: "900", color: Colors.text },
  statLabel:    { fontSize: 10, color: Colors.textMuted },

  prodStats:      { flexDirection: "row" },
  prodStatItem:   { flex: 1, alignItems: "center" },
  prodStatBorder: { borderLeftWidth: 1, borderLeftColor: "rgba(184,134,11,0.1)" },
  prodStatNum:    { fontSize: 28, fontWeight: "900", color: Colors.text },
  prodStatLabel:  { fontSize: 11, color: Colors.textMuted, marginTop: 2 },

  orderRow:     { flexDirection: "row", alignItems: "center", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "rgba(184,134,11,0.07)" },
  orderIdText:  { flex: 1, fontSize: 12, fontWeight: "700", color: Colors.text, letterSpacing: 0.5 },
  orderStatus:  { fontSize: 11, color: Colors.textMuted, marginRight: 12 },
  orderAmount:  { fontSize: 13, fontWeight: "800", color: Colors.primary },
});
