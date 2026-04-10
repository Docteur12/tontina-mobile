import { useEffect, useState } from "react";
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator, Image,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { apiFetch } from "@/lib/api";
import { formatPrice, calculateMonthly } from "@/lib/utils";

interface Product {
  id: string; slug: string; name: string; price: number;
  images: string[]; cotisationEnabled: boolean;
  maxMonths: number; interestRate: number;
  category: { name: string };
}

export default function HomeScreen() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    apiFetch<Product[]>("/api/products?take=6")
      .then(setProducts)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* ── Hero ── */}
        <View style={styles.hero}>
          <View style={styles.heroBadge}>
            <Text style={styles.heroBadgeText}>🌍 LA FINTECH AFRICAINE</Text>
          </View>
          <Text style={styles.heroTitle}>
            Achetez maintenant,{"\n"}
            <Text style={{ color: Colors.accent }}>payez à votre rythme</Text>
          </Text>
          <Text style={styles.heroSub}>
            Cotisation · Tontine numérique · MoMo & Orange Money
          </Text>
          <TouchableOpacity
            style={styles.heroCta}
            onPress={() => router.push("/(tabs)/products")}
          >
            <Ionicons name="storefront-outline" size={18} color="#fff" />
            <Text style={styles.heroCtaText}>Voir les produits</Text>
          </TouchableOpacity>

          {/* Stats */}
          <View style={styles.statsRow}>
            {[
              { value: "3–12", label: "mois de cotisation" },
              { value: "0%",   label: "carte requise" },
              { value: "🇨🇲",  label: "Livraison Cameroun" },
            ].map((s, i) => (
              <View key={i} style={[styles.statItem, i > 0 && styles.statBorder]}>
                <Text style={styles.statValue}>{s.value}</Text>
                <Text style={styles.statLabel}>{s.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* ── Produits vedettes ── */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Produits vedettes</Text>
            <TouchableOpacity onPress={() => router.push("/(tabs)/products")}>
              <Text style={styles.seeAll}>Voir tout →</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <ActivityIndicator color={Colors.primary} style={{ marginTop: 24 }} />
          ) : (
            <View style={styles.grid}>
              {products.map((p) => {
                const monthly = p.cotisationEnabled
                  ? calculateMonthly(p.price, p.maxMonths, p.interestRate)
                  : null;
                return (
                  <TouchableOpacity
                    key={p.id}
                    style={styles.card}
                    onPress={() => router.push(`/product/${p.slug}`)}
                    activeOpacity={0.85}
                  >
                    {/* Image */}
                    <View style={styles.cardImg}>
                      {p.images[0]
                        ? <Image source={{ uri: p.images[0] }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
                        : <Text style={{ fontSize: 32 }}>📦</Text>}
                      {p.cotisationEnabled && (
                        <View style={styles.badgeCotis}>
                          <Text style={styles.badgeCotisText}>Cotisation ✓</Text>
                        </View>
                      )}
                    </View>
                    {/* Infos */}
                    <View style={styles.cardBody}>
                      <Text style={styles.cardCat}>{p.category.name}</Text>
                      <Text style={styles.cardName} numberOfLines={2}>{p.name}</Text>
                      {monthly ? (
                        <>
                          <Text style={styles.cardPrice}>{formatPrice(monthly)}<Text style={styles.cardPriceSub}>/mois</Text></Text>
                          <Text style={styles.cardTotal}>Total : {formatPrice(p.price)}</Text>
                        </>
                      ) : (
                        <Text style={styles.cardPrice}>{formatPrice(p.price)}</Text>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        {/* ── Comment ça marche ── */}
        <View style={[styles.section, { backgroundColor: Colors.green, marginHorizontal: 0, borderRadius: 0, paddingHorizontal: 20 }]}>
          <Text style={[styles.sectionTitle, { marginBottom: 16 }]}>Comment ça marche ?</Text>
          {[
            { n: "1", t: "Choisissez votre produit",    s: "Parcourez notre catalogue" },
            { n: "2", t: "Choisissez vos mensualités",  s: "3, 6, 9 ou 12 mois selon le produit" },
            { n: "3", t: "Payez via MoMo",              s: "MTN MoMo ou Orange Money" },
            { n: "4", t: "Livraison au Cameroun",       s: "Après paiement complet de toutes les mensualités" },
          ].map((step) => (
            <View key={step.n} style={styles.step}>
              <View style={styles.stepNum}>
                <Text style={styles.stepNumText}>{step.n}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.stepTitle}>{step.t}</Text>
                <Text style={styles.stepSub}>{step.s}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: "#0D1A0D",
    paddingHorizontal: 20,
    paddingTop: 32,
    paddingBottom: 40,
    alignItems: "center",
  },
  heroBadge: {
    backgroundColor: "rgba(184,134,11,0.2)",
    borderWidth: 1,
    borderColor: "rgba(184,134,11,0.4)",
    borderRadius: 100,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginBottom: 20,
  },
  heroBadgeText: { color: Colors.gold, fontSize: 11, fontWeight: "700", letterSpacing: 1 },
  heroTitle: {
    color: "#F5F0E8",
    fontSize: 28,
    fontWeight: "800",
    textAlign: "center",
    lineHeight: 36,
    marginBottom: 12,
  },
  heroSub: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 14,
    textAlign: "center",
    marginBottom: 24,
  },
  heroCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.primary,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 16,
    marginBottom: 32,
  },
  heroCtaText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  statsRow: { flexDirection: "row", width: "100%" },
  statItem: { flex: 1, alignItems: "center" },
  statBorder: { borderLeftWidth: 1, borderLeftColor: "rgba(255,255,255,0.15)" },
  statValue: { color: "#F5F0E8", fontSize: 20, fontWeight: "900" },
  statLabel: { color: "rgba(255,255,255,0.45)", fontSize: 10, marginTop: 2, textAlign: "center" },

  section: { padding: 20 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: "800", color: Colors.text },
  seeAll: { fontSize: 13, fontWeight: "600", color: Colors.primary },

  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  card: {
    width: "47.5%",
    backgroundColor: Colors.bgCard,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(224,123,32,0.1)",
  },
  cardImg: {
    aspectRatio: 1,
    backgroundColor: "#F7F4F0",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  badgeCotis: {
    position: "absolute",
    top: 8,
    left: 8,
    backgroundColor: "rgba(184,134,11,0.9)",
    borderRadius: 100,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeCotisText: { color: "#fff", fontSize: 9, fontWeight: "700" },
  cardBody: { padding: 10 },
  cardCat: { fontSize: 9, fontWeight: "700", color: Colors.textMuted, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 2 },
  cardName: { fontSize: 12, fontWeight: "700", color: Colors.text, lineHeight: 16, marginBottom: 6 },
  cardPrice: { fontSize: 18, fontWeight: "900", color: Colors.primary },
  cardPriceSub: { fontSize: 11, fontWeight: "400", color: Colors.textMuted },
  cardTotal: { fontSize: 10, color: Colors.gold, marginTop: 1 },

  step: { flexDirection: "row", alignItems: "flex-start", gap: 14, marginBottom: 16 },
  stepNum: {
    width: 32, height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  stepNumText: { color: "#fff", fontWeight: "800", fontSize: 14 },
  stepTitle: { fontSize: 14, fontWeight: "700", color: Colors.text },
  stepSub: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
});
