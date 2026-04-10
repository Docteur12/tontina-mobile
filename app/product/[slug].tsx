import { useEffect, useState } from "react";
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator, Image, Share,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { apiFetch } from "@/lib/api";
import { formatPrice } from "@/lib/utils";
import { useCartStore } from "@/store/cart";

interface Product {
  id: string; slug: string; name: string; description: string;
  price: number; stock: number; reservedStock: number;
  images: string[]; cotisationEnabled: boolean;
  maxMonths: number; interestRate: number;
  brand: string | null;
  category: { name: string };
  vendor?: { shopName: string; slug: string } | null;
}

interface CotisationPlan {
  months:        number;
  monthlyAmount: number;
  totalAmount:   number;
  interestRate:  number;
  fees:          number;
}

export default function ProductScreen() {
  const { slug }  = useLocalSearchParams<{ slug: string }>();
  const router    = useRouter();
  const addItem   = useCartStore((s) => s.addItem);

  const [product,    setProduct]    = useState<Product | null>(null);
  const [plans,      setPlans]      = useState<CotisationPlan[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [imgIdx,     setImgIdx]     = useState(0);
  const [qty,        setQty]        = useState(1);
  const [added,      setAdded]      = useState(false);
  const [showPlans,  setShowPlans]  = useState(false);

  useEffect(() => {
    apiFetch<Product>(`/api/products/${slug}`)
      .then((p) => {
        setProduct(p);
        if (p.cotisationEnabled) fetchPlans(p, 1);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [slug]);

  async function fetchPlans(p: Product, q: number) {
    try {
      const data = await apiFetch<{ plans: CotisationPlan[] }>(
        `/api/cotisation/calculate?productId=${p.id}&quantity=${q}`
      );
      setPlans(data.plans ?? []);
    } catch {
      // Fallback : calcul local avec le taux du produit
      const localPlans = [3, 6, 9, 12]
        .filter((m) => m <= p.maxMonths)
        .map((months) => {
          const total   = Math.round(p.price * q * (1 + p.interestRate / 100));
          const monthly = Math.round(total / months);
          return { months, monthlyAmount: monthly, totalAmount: total, interestRate: p.interestRate, fees: total - p.price * q };
        });
      setPlans(localPlans);
    }
  }

  function changeQty(newQty: number) {
    setQty(newQty);
    if (product?.cotisationEnabled) fetchPlans(product, newQty);
  }

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.bg, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    );
  }

  if (!product) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.bg, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ fontSize: 40 }}>📦</Text>
        <Text style={{ marginTop: 12, color: Colors.textMuted, fontWeight: "600" }}>Produit introuvable</Text>
      </View>
    );
  }

  const available   = product.stock - product.reservedStock;
  const midPlan     = plans[Math.floor(plans.length / 2)];
  const cheapest    = plans[0];

  function handleAddToCart() {
    addItem({
      productId:         product!.id,
      name:              product!.name,
      price:             product!.price,
      quantity:          qty,
      image:             product!.images[0] ?? "",
      cotisationEnabled: product!.cotisationEnabled,
      maxMonths:         product!.maxMonths,
      interestRate:      product!.interestRate,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  }

  function handleShare() {
    Share.share({
      message: `Découvrez ${product!.name} sur CotisShop !\nhttps://tontinamarket.com/products/${product!.slug}`,
      title:   product!.name,
    });
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: Colors.bg }} showsVerticalScrollIndicator={false}>

      {/* ── Galerie ── */}
      <View style={styles.gallery}>
        {product.images[imgIdx]
          ? <Image source={{ uri: product.images[imgIdx] }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
          : <Text style={{ fontSize: 64 }}>📦</Text>}

        {product.images.length > 1 && (
          <View style={styles.thumbs}>
            {product.images.map((img, i) => (
              <TouchableOpacity key={i} onPress={() => setImgIdx(i)}
                style={[styles.thumb, i === imgIdx && styles.thumbActive]}>
                <Image source={{ uri: img }} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
              </TouchableOpacity>
            ))}
          </View>
        )}

        <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
          <Ionicons name="share-outline" size={20} color={Colors.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>

        {/* ── En-tête ── */}
        <View style={styles.metaRow}>
          <View style={styles.catBadge}>
            <Text style={styles.catBadgeText}>{product.category.name}</Text>
          </View>
          {product.brand && <Text style={styles.brand}>{product.brand}</Text>}
        </View>

        <Text style={styles.name}>{product.name}</Text>

        {/* ── Prix ── */}
        <View style={styles.priceBox}>
          <Text style={styles.price}>{formatPrice(product.price)}</Text>
          {cheapest && (
            <Text style={styles.priceMonthly}>
              dès {formatPrice(cheapest.monthlyAmount)}/mois en cotisation
            </Text>
          )}
        </View>

        {/* ── Stock ── */}
        <View style={styles.stockRow}>
          {available > 5 ? (
            <StockBadge color={Colors.success} bg={Colors.successBg} label={`${available} en stock`} />
          ) : available > 0 ? (
            <StockBadge color={Colors.warning} bg={Colors.warningBg} label={`Plus que ${available} !`} />
          ) : (
            <StockBadge color={Colors.danger}  bg={Colors.dangerBg}  label="Rupture de stock" />
          )}
        </View>

        {/* ── Boutique vendeur ── */}
        {product.vendor?.shopName && (
          <TouchableOpacity
            style={styles.vendorRow}
            onPress={() => router.push(`/(tabs)/products` as any)}
            activeOpacity={0.7}
          >
            <Ionicons name="storefront-outline" size={16} color={Colors.primary} />
            <Text style={styles.vendorName}>Vendu par {product.vendor.shopName}</Text>
            <Ionicons name="chevron-forward" size={14} color={Colors.textMuted} />
          </TouchableOpacity>
        )}

        {/* ── Description ── */}
        {product.description && (
          <Text style={styles.description}>{product.description}</Text>
        )}

        {/* ── Plans cotisation ── */}
        {product.cotisationEnabled && plans.length > 0 && (
          <View style={styles.plansBox}>
            <TouchableOpacity style={styles.plansHeader} onPress={() => setShowPlans(!showPlans)}>
              <Ionicons name="calendar-outline" size={16} color={Colors.gold} />
              <Text style={styles.plansHeaderText}>Simuler la cotisation</Text>
              <Ionicons name={showPlans ? "chevron-up" : "chevron-down"} size={16} color={Colors.textMuted} />
            </TouchableOpacity>

            {showPlans && (
              <View style={styles.plansGrid}>
                {plans.map((plan) => {
                  const isBest = midPlan && plan.months === midPlan.months;
                  return (
                    <View key={plan.months} style={[styles.planCard, isBest && styles.planCardBest]}>
                      {isBest && <Text style={styles.planBestLabel}>⭐ Recommandé</Text>}
                      <Text style={styles.planMonths}>{plan.months} mois</Text>
                      <Text style={[styles.planAmount, isBest && { color: Colors.gold }]}>
                        {formatPrice(plan.monthlyAmount)}
                        <Text style={styles.planSub}>/mois</Text>
                      </Text>
                      <Text style={styles.planTotal}>Total : {formatPrice(plan.totalAmount)}</Text>
                      <Text style={styles.planFees}>Frais {plan.interestRate}%</Text>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* ── Quantité ── */}
        <View style={styles.qtySection}>
          <Text style={styles.qtyLabel}>Quantité</Text>
          <View style={styles.qtyRow}>
            <TouchableOpacity style={styles.qtyBtn} onPress={() => changeQty(Math.max(1, qty - 1))}>
              <Text style={styles.qtyBtnText}>−</Text>
            </TouchableOpacity>
            <Text style={styles.qtyVal}>{qty}</Text>
            <TouchableOpacity
              style={styles.qtyBtn}
              onPress={() => changeQty(Math.min(available || 1, qty + 1))}
              disabled={available === 0}
            >
              <Text style={styles.qtyBtnText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── CTA ── */}
        <TouchableOpacity
          style={[
            styles.ctaBtn,
            { backgroundColor: added ? Colors.primary : available === 0 ? "#d1d5db" : Colors.accent },
          ]}
          onPress={handleAddToCart}
          disabled={available === 0}
          activeOpacity={0.85}
        >
          <Ionicons name={added ? "checkmark-circle-outline" : "cart-outline"} size={20} color="#fff" />
          <Text style={styles.ctaBtnText}>
            {added ? "Ajouté au panier ✓" : available === 0 ? "Rupture de stock" : "Ajouter au panier"}
          </Text>
        </TouchableOpacity>

        {/* ── Livraison ── */}
        <View style={styles.infoBox}>
          <Ionicons name="location-outline" size={16} color={Colors.primary} />
          <Text style={styles.infoBoxText}>
            Livraison au Cameroun uniquement · après paiement complet de toutes les mensualités
          </Text>
        </View>

        <View style={{ height: 32 }} />
      </View>
    </ScrollView>
  );
}

function StockBadge({ color, bg, label }: { color: string; bg: string; label: string }) {
  return (
    <View style={[styles.stockBadge, { backgroundColor: bg }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.stockText, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  gallery: {
    height: 320, backgroundColor: Colors.bgCard,
    alignItems: "center", justifyContent: "center", position: "relative",
  },
  thumbs:     { position: "absolute", bottom: 12, flexDirection: "row", gap: 6 },
  thumb:      { width: 44, height: 44, borderRadius: 8, overflow: "hidden", borderWidth: 2, borderColor: "transparent" },
  thumbActive: { borderColor: Colors.gold },
  shareBtn: {
    position: "absolute", top: 12, right: 12,
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.85)",
    alignItems: "center", justifyContent: "center",
  },
  content:  { padding: 20 },
  metaRow:  { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 },
  catBadge: { backgroundColor: Colors.green, borderRadius: 100, paddingHorizontal: 12, paddingVertical: 5 },
  catBadgeText: { color: Colors.primary, fontSize: 11, fontWeight: "700" },
  brand:    { fontSize: 12, color: Colors.textMuted },
  name:     { fontSize: 22, fontWeight: "900", color: Colors.text, lineHeight: 28, marginBottom: 16 },
  priceBox: {
    backgroundColor: Colors.bgCard, borderRadius: 16, padding: 16, marginBottom: 14,
    borderWidth: 1, borderColor: "rgba(184,134,11,0.15)",
  },
  price:        { fontSize: 32, fontWeight: "900", color: Colors.accent },
  priceMonthly: { fontSize: 13, color: Colors.primary, fontWeight: "600", marginTop: 4 },
  stockRow:   { marginBottom: 14 },
  stockBadge: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 100, alignSelf: "flex-start" },
  dot:        { width: 7, height: 7, borderRadius: 4 },
  stockText:  { fontSize: 12, fontWeight: "700" },
  vendorRow: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: Colors.green,
    borderRadius: 12, padding: 12, marginBottom: 14,
  },
  vendorName: { flex: 1, fontSize: 13, color: Colors.primary, fontWeight: "600" },
  description: {
    fontSize: 14, color: Colors.textLight, lineHeight: 22,
    backgroundColor: "rgba(255,255,255,0.5)",
    borderRadius: 14, padding: 14, marginBottom: 16,
    borderWidth: 1, borderColor: "rgba(184,134,11,0.1)",
  },
  plansBox:   { borderRadius: 16, overflow: "hidden", borderWidth: 1.5, borderColor: "rgba(184,134,11,0.25)", marginBottom: 16 },
  plansHeader: { flexDirection: "row", alignItems: "center", gap: 8, padding: 14, backgroundColor: Colors.bgCard },
  plansHeaderText: { flex: 1, fontSize: 13, fontWeight: "700", color: Colors.textLight },
  plansGrid:  { flexDirection: "row", flexWrap: "wrap" },
  planCard:   { width: "50%", padding: 12, borderTopWidth: 1, borderRightWidth: 1, borderColor: "rgba(184,134,11,0.1)", backgroundColor: "#FEFCF8" },
  planCardBest: { backgroundColor: "#FFFBF0", borderTopColor: Colors.gold, borderTopWidth: 2 },
  planBestLabel: { fontSize: 9, color: Colors.gold, fontWeight: "700", marginBottom: 4 },
  planMonths: { fontSize: 11, color: Colors.textMuted, marginBottom: 2 },
  planAmount: { fontSize: 18, fontWeight: "900", color: Colors.primary },
  planSub:    { fontSize: 10, fontWeight: "400", color: Colors.textMuted },
  planTotal:  { fontSize: 10, color: Colors.textMuted, marginTop: 2 },
  planFees:   { fontSize: 9, color: Colors.textMuted, marginTop: 1 },
  qtySection: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  qtyLabel:   { fontSize: 15, fontWeight: "600", color: Colors.textLight },
  qtyRow:     { flexDirection: "row", alignItems: "center", gap: 12 },
  qtyBtn:     { width: 36, height: 36, borderRadius: 10, backgroundColor: Colors.bgCard, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: "rgba(184,134,11,0.25)" },
  qtyBtnText: { fontSize: 18, fontWeight: "700", color: Colors.text },
  qtyVal:     { fontSize: 18, fontWeight: "900", color: Colors.text, minWidth: 24, textAlign: "center" },
  ctaBtn:     { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 18, borderRadius: 16, marginBottom: 14 },
  ctaBtnText: { color: "#fff", fontSize: 16, fontWeight: "800" },
  infoBox:    { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: Colors.green, borderRadius: 12, padding: 12 },
  infoBoxText: { flex: 1, fontSize: 12, color: Colors.primary, fontWeight: "500" },
});
