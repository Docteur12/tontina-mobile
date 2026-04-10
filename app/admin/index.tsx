import { useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, ActivityIndicator, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { formatPrice } from "@/lib/utils";

interface AdminStats {
  totalOrders: number; pendingOrders: number; totalUsers: number;
  activeCotisations: number; overdueCotisations: number;
  revenue: number; pendingRevenue: number;
  recentOrders: { id: string; status: string; totalAmount: number; user: { name: string } }[];
  recentCotisations: { id: string; status: string; monthlyAmount: number; user: { name: string } }[];
}

const NAV_MODULES = [
  { icon: "cube-outline",       label: "Commandes",   href: "/admin/orders",      badge: "pendingOrders" },
  { icon: "receipt-outline",    label: "Cotisations", href: "/admin/cotisations", badge: "overdueCotisations" },
  { icon: "storefront-outline", label: "Produits",    href: "/admin/products",    badge: null },
  { icon: "people-outline",     label: "Vendeurs",    href: "/admin/vendors",     badge: null },
];

export default function AdminDashboard() {
  const router = useRouter();
  const { token, user } = useAuthStore();
  const [stats,   setStats]   = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<AdminStats>("/api/admin/mobile/stats", { token: token ?? undefined })
      .then(setStats)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0D1A0D" }} edges={["bottom"]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 40 }}>

        {/* Header */}
        <View style={styles.topBar}>
          <View>
            <Text style={styles.topGreet}>Tableau de bord 🛡️</Text>
            <Text style={styles.topName}>{user?.name}</Text>
          </View>
          {loading && <ActivityIndicator color={Colors.gold} />}
        </View>

        {/* KPIs */}
        {stats && (
          <View style={styles.kpiGrid}>
            <KpiCard label="Commandes"          value={stats.totalOrders}          icon="cube-outline"    color={Colors.accent} />
            <KpiCard label="Clients"             value={stats.totalUsers}            icon="people-outline"  color={Colors.primary} />
            <KpiCard label="Cotisations actives" value={stats.activeCotisations}     icon="receipt-outline" color={Colors.gold} />
            <KpiCard label="En retard"           value={stats.overdueCotisations}    icon="warning-outline" color={Colors.danger} />
          </View>
        )}

        {/* Revenus */}
        {stats && (
          <View style={styles.revenueCard}>
            <Text style={styles.revenueTitle}>Revenus encaissés</Text>
            <Text style={styles.revenueValue}>{formatPrice(stats.revenue)}</Text>
            <View style={styles.revenueSub}>
              <Ionicons name="time-outline" size={13} color="rgba(255,255,255,0.4)" />
              <Text style={styles.revenueSubText}>En attente : {formatPrice(stats.pendingRevenue)}</Text>
            </View>
          </View>
        )}

        {/* Navigation modules */}
        <View style={styles.modulesGrid}>
          {NAV_MODULES.map((m) => {
            const badgeVal = stats && m.badge ? (stats as any)[m.badge] as number : 0;
            return (
              <TouchableOpacity key={m.href} style={styles.moduleCard} onPress={() => router.push(m.href as any)} activeOpacity={0.8}>
                <View style={styles.moduleIconWrap}>
                  <Ionicons name={m.icon as any} size={24} color={Colors.gold} />
                  {badgeVal > 0 && (
                    <View style={styles.moduleBadge}>
                      <Text style={styles.moduleBadgeText}>{badgeVal}</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.moduleLabel}>{m.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Commandes récentes */}
        {stats && stats.recentOrders.length > 0 && (
          <View style={styles.listCard}>
            <Text style={styles.listTitle}>Commandes récentes</Text>
            {stats.recentOrders.map((o) => (
              <View key={o.id} style={styles.listRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listName}>{o.user?.name ?? "—"}</Text>
                  <Text style={styles.listSub}>#{o.id.slice(-6).toUpperCase()} · {o.status}</Text>
                </View>
                <Text style={styles.listAmount}>{formatPrice(o.totalAmount)}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Cotisations récentes */}
        {stats && stats.recentCotisations.length > 0 && (
          <View style={styles.listCard}>
            <Text style={styles.listTitle}>Cotisations récentes</Text>
            {stats.recentCotisations.map((c) => (
              <View key={c.id} style={styles.listRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listName}>{c.user?.name ?? "—"}</Text>
                  <Text style={styles.listSub}>#{c.id.slice(-6).toUpperCase()} · {c.status}</Text>
                </View>
                <Text style={styles.listAmount}>{formatPrice(c.monthlyAmount)}/mois</Text>
              </View>
            ))}
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

function KpiCard({ label, value, icon, color }: { label: string; value: number; icon: string; color: string }) {
  return (
    <View style={styles.kpiCard}>
      <Ionicons name={icon as any} size={20} color={color} />
      <Text style={styles.kpiValue}>{value}</Text>
      <Text style={styles.kpiLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar:     { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  topGreet:   { fontSize: 12, color: "rgba(255,255,255,0.4)", fontWeight: "600" },
  topName:    { fontSize: 22, fontWeight: "900", color: Colors.gold },

  kpiGrid:    { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  kpiCard:    { width: "47%", backgroundColor: "rgba(255,255,255,0.06)", borderRadius: 16, padding: 16, gap: 6, borderWidth: 1, borderColor: "rgba(184,134,11,0.15)" },
  kpiValue:   { fontSize: 28, fontWeight: "900", color: "#F5F0E8" },
  kpiLabel:   { fontSize: 10, color: "rgba(255,255,255,0.4)" },

  revenueCard: { backgroundColor: Colors.primary, borderRadius: 18, padding: 20 },
  revenueTitle:{ fontSize: 12, color: "rgba(255,255,255,0.6)", fontWeight: "600", marginBottom: 4 },
  revenueValue:{ fontSize: 32, fontWeight: "900", color: "#fff" },
  revenueSub:  { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 },
  revenueSubText: { fontSize: 12, color: "rgba(255,255,255,0.45)" },

  modulesGrid:    { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  moduleCard:     { width: "47%", backgroundColor: "rgba(255,255,255,0.05)", borderRadius: 16, padding: 18, alignItems: "center", gap: 10, borderWidth: 1, borderColor: "rgba(184,134,11,0.18)" },
  moduleIconWrap: { position: "relative" },
  moduleBadge:    { position: "absolute", top: -6, right: -10, backgroundColor: Colors.danger, borderRadius: 8, minWidth: 16, height: 16, alignItems: "center", justifyContent: "center", paddingHorizontal: 3 },
  moduleBadgeText:{ color: "#fff", fontSize: 9, fontWeight: "800" },
  moduleLabel:    { fontSize: 12, fontWeight: "700", color: "#F5F0E8", textAlign: "center" },

  listCard:   { backgroundColor: "rgba(255,255,255,0.05)", borderRadius: 18, padding: 16, borderWidth: 1, borderColor: "rgba(184,134,11,0.12)" },
  listTitle:  { fontSize: 13, fontWeight: "800", color: Colors.gold, marginBottom: 12 },
  listRow:    { flexDirection: "row", alignItems: "center", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.05)" },
  listName:   { fontSize: 13, fontWeight: "700", color: "#F5F0E8" },
  listSub:    { fontSize: 10, color: "rgba(255,255,255,0.35)", marginTop: 2 },
  listAmount: { fontSize: 13, fontWeight: "800", color: Colors.gold },
});
