import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Alert, Image,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { useCartStore, itemMonthly, CartItem } from "@/store/cart";
import { formatPrice } from "@/lib/utils";

// Frais de livraison fixes (pourra être dynamique à l'étape 5)
const SHIPPING = 2000; // XAF

export default function CartScreen() {
  const router = useRouter();
  const { items, removeItem, updateQty, total, clear } = useCartStore();

  // ── Panier vide ──
  if (items.length === 0) {
    return (
      <SafeAreaView style={styles.emptyContainer}>
        <Text style={{ fontSize: 56, marginBottom: 16 }}>🛒</Text>
        <Text style={styles.emptyTitle}>Panier vide</Text>
        <Text style={styles.emptySub}>Ajoutez des produits pour commencer</Text>
        <TouchableOpacity
          style={styles.emptyBtn}
          onPress={() => router.push("/(tabs)/products")}
        >
          <Text style={styles.emptyBtnText}>Voir les produits</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const subtotal    = total();
  const grandTotal  = subtotal + SHIPPING;
  const allCotis    = items.every((i) => i.cotisationEnabled);
  const someCotis   = items.some((i) => i.cotisationEnabled);

  function confirmClear() {
    Alert.alert("Vider le panier", "Tous les articles seront supprimés.", [
      { text: "Annuler", style: "cancel" },
      { text: "Vider", style: "destructive", onPress: clear },
    ]);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>

      {/* ── Header ── */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mon panier</Text>
        <TouchableOpacity onPress={confirmClear}>
          <Text style={styles.clearBtn}>Tout effacer</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={items}
        keyExtractor={(i) => i.productId}
        contentContainerStyle={{ padding: 16, paddingBottom: 280 }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => <CartItemRow item={item} onRemove={removeItem} onQtyChange={updateQty} />}
        ListFooterComponent={<CartSummary subtotal={subtotal} shipping={SHIPPING} total={grandTotal} hasCotis={someCotis} />}
      />

      {/* ── Footer fixe ── */}
      <View style={styles.footer}>
        <View style={styles.footerTotal}>
          <Text style={styles.footerLabel}>Total ({items.length} article{items.length > 1 ? "s" : ""})</Text>
          <Text style={styles.footerValue}>{formatPrice(grandTotal)}</Text>
        </View>

        <TouchableOpacity
          style={styles.checkoutBtn}
          onPress={() => router.push("/checkout" as any)}
          activeOpacity={0.85}
        >
          <Ionicons name="arrow-forward-circle-outline" size={20} color="#fff" />
          <Text style={styles.checkoutBtnText}>Passer la commande</Text>
        </TouchableOpacity>

        {allCotis && (
          <Text style={styles.cotisHint}>
            💡 Tous vos articles sont éligibles à la cotisation
          </Text>
        )}
      </View>
    </SafeAreaView>
  );
}

// ── Ligne article ──────────────────────────────────────────────────────────
function CartItemRow({
  item, onRemove, onQtyChange,
}: {
  item: CartItem;
  onRemove: (id: string) => void;
  onQtyChange: (id: string, qty: number) => void;
}) {
  const monthly    = itemMonthly(item);
  const lineTotal  = item.price * item.quantity;

  return (
    <View style={styles.item}>
      {/* Image */}
      <View style={styles.itemImg}>
        {item.image
          ? <Image source={{ uri: item.image }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
          : <Text style={{ fontSize: 24 }}>📦</Text>}
      </View>

      {/* Infos */}
      <View style={{ flex: 1 }}>
        <Text style={styles.itemName} numberOfLines={2}>{item.name}</Text>

        <View style={styles.itemPriceRow}>
          <Text style={styles.itemUnit}>{formatPrice(item.price)} / unité</Text>
          <Text style={styles.itemLineTotal}>{formatPrice(lineTotal)}</Text>
        </View>

        {monthly && (
          <View style={styles.cotisTag}>
            <Ionicons name="calendar-outline" size={10} color={Colors.gold} />
            <Text style={styles.cotisTagText}>
              dès {formatPrice(monthly)}/mois en cotisation
            </Text>
          </View>
        )}

        {/* Quantité */}
        <View style={styles.qtyRow}>
          <TouchableOpacity
            style={styles.qtyBtn}
            onPress={() => onQtyChange(item.productId, item.quantity - 1)}
          >
            <Text style={styles.qtyBtnText}>−</Text>
          </TouchableOpacity>
          <Text style={styles.qtyVal}>{item.quantity}</Text>
          <TouchableOpacity
            style={styles.qtyBtn}
            onPress={() => onQtyChange(item.productId, item.quantity + 1)}
          >
            <Text style={styles.qtyBtnText}>+</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Supprimer */}
      <TouchableOpacity
        style={styles.deleteBtn}
        onPress={() =>
          Alert.alert("Supprimer", `Retirer "${item.name}" du panier ?`, [
            { text: "Annuler", style: "cancel" },
            { text: "Supprimer", style: "destructive", onPress: () => onRemove(item.productId) },
          ])
        }
      >
        <Ionicons name="trash-outline" size={18} color={Colors.textMuted} />
      </TouchableOpacity>
    </View>
  );
}

// ── Résumé commande ────────────────────────────────────────────────────────
function CartSummary({
  subtotal, shipping, total, hasCotis,
}: {
  subtotal: number; shipping: number; total: number; hasCotis: boolean;
}) {
  return (
    <View style={styles.summary}>
      <Text style={styles.summaryTitle}>Résumé</Text>

      <SummaryRow label="Sous-total"           value={formatPrice(subtotal)} />
      <SummaryRow label="Frais de livraison"   value={formatPrice(shipping)} />
      <View style={styles.summaryDivider} />
      <SummaryRow label="Total" value={formatPrice(total)} bold />

      {hasCotis && (
        <View style={styles.cotisNote}>
          <Ionicons name="information-circle-outline" size={14} color={Colors.gold} />
          <Text style={styles.cotisNoteText}>
            Le paiement en cotisation sera configuré à l'étape suivante.
            La livraison se fait après la dernière mensualité.
          </Text>
        </View>
      )}
    </View>
  );
}

function SummaryRow({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={[styles.summaryLabel, bold && styles.summaryLabelBold]}>{label}</Text>
      <Text style={[styles.summaryValue, bold && styles.summaryValueBold]}>{value}</Text>
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  emptyContainer: { flex: 1, backgroundColor: Colors.bg, alignItems: "center", justifyContent: "center" },
  emptyTitle:     { fontSize: 18, fontWeight: "800", color: Colors.text, marginBottom: 8 },
  emptySub:       { fontSize: 14, color: Colors.textMuted, marginBottom: 24 },
  emptyBtn:       { backgroundColor: Colors.primary, paddingHorizontal: 28, paddingVertical: 14, borderRadius: 16 },
  emptyBtnText:   { color: "#fff", fontWeight: "700", fontSize: 15 },

  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, paddingBottom: 8 },
  headerTitle: { fontSize: 24, fontWeight: "900", color: Colors.text },
  clearBtn:    { color: Colors.danger, fontSize: 13, fontWeight: "600" },

  item: {
    flexDirection: "row", gap: 12,
    backgroundColor: Colors.bgCard,
    borderRadius: 16, padding: 12, marginBottom: 10,
    borderWidth: 1, borderColor: "rgba(184,134,11,0.12)",
  },
  itemImg: {
    width: 80, height: 80, borderRadius: 12,
    backgroundColor: "#F7F4F0", overflow: "hidden",
    alignItems: "center", justifyContent: "center",
  },
  itemName:      { fontSize: 13, fontWeight: "700", color: Colors.text, lineHeight: 18 },
  itemPriceRow:  { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 4 },
  itemUnit:      { fontSize: 11, color: Colors.textMuted },
  itemLineTotal: { fontSize: 15, fontWeight: "900", color: Colors.primary },
  cotisTag: {
    flexDirection: "row", alignItems: "center", gap: 4,
    marginTop: 4,
  },
  cotisTagText: { fontSize: 10, color: Colors.gold, fontWeight: "600" },
  qtyRow:    { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 8 },
  qtyBtn:    { width: 28, height: 28, borderRadius: 8, backgroundColor: Colors.bg, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(184,134,11,0.2)" },
  qtyBtnText: { fontSize: 16, fontWeight: "700", color: Colors.text },
  qtyVal:    { fontSize: 15, fontWeight: "800", color: Colors.text, minWidth: 20, textAlign: "center" },
  deleteBtn: { padding: 4, justifyContent: "flex-start", paddingTop: 2 },

  summary: {
    backgroundColor: Colors.bgCard,
    borderRadius: 18, padding: 18, marginTop: 4,
    borderWidth: 1, borderColor: "rgba(184,134,11,0.12)",
  },
  summaryTitle:      { fontSize: 15, fontWeight: "800", color: Colors.text, marginBottom: 14 },
  summaryRow:        { flexDirection: "row", justifyContent: "space-between", marginBottom: 10 },
  summaryLabel:      { fontSize: 14, color: Colors.textMuted },
  summaryLabelBold:  { fontSize: 15, fontWeight: "800", color: Colors.text },
  summaryValue:      { fontSize: 14, color: Colors.text, fontWeight: "600" },
  summaryValueBold:  { fontSize: 18, fontWeight: "900", color: Colors.accent },
  summaryDivider:    { height: 1, backgroundColor: "rgba(184,134,11,0.12)", marginVertical: 10 },
  cotisNote: {
    flexDirection: "row", alignItems: "flex-start", gap: 8,
    backgroundColor: Colors.warningBg,
    borderRadius: 12, padding: 12, marginTop: 12,
  },
  cotisNoteText: { flex: 1, fontSize: 11, color: Colors.warning, lineHeight: 16 },

  footer: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    backgroundColor: Colors.bgLight,
    borderTopWidth: 1, borderTopColor: "rgba(184,134,11,0.15)",
    padding: 20, paddingBottom: 32,
  },
  footerTotal: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  footerLabel: { fontSize: 14, color: Colors.textMuted, fontWeight: "600" },
  footerValue: { fontSize: 22, fontWeight: "900", color: Colors.text },
  checkoutBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
    backgroundColor: Colors.primary,
    paddingVertical: 16, borderRadius: 16, marginBottom: 10,
  },
  checkoutBtnText: { color: "#fff", fontSize: 16, fontWeight: "800" },
  cotisHint:       { fontSize: 11, color: Colors.primary, textAlign: "center", fontWeight: "600" },
});
