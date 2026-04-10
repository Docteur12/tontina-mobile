import { useEffect, useState } from "react";
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, ActivityIndicator, Alert, KeyboardAvoidingView, Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { useCartStore } from "@/store/cart";
import { useAuthStore } from "@/store/auth";
import { apiFetch } from "@/lib/api";
import { formatPrice } from "@/lib/utils";

type PaymentType = "immediate" | "cotisation";

interface Plan {
  months:        number;
  monthlyAmount: number;
  totalWithFees: number;
  interestRate:  number;
}

const SHIPPING = 2000;

export default function CheckoutScreen() {
  const router    = useRouter();
  const { items, total, clear } = useCartStore();
  const { token, user }        = useAuthStore();

  // ── Formulaire ──
  const [address,      setAddress]      = useState("");
  const [city,         setCity]         = useState("");
  const [paymentType,  setPaymentType]  = useState<PaymentType>("immediate");
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [plans,        setPlans]        = useState<Plan[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [submitting,   setSubmitting]   = useState(false);

  const subtotal   = total();
  const grandTotal = subtotal + SHIPPING;

  // Charger les plans cotisation dès que l'utilisateur sélectionne "cotisation"
  useEffect(() => {
    if (paymentType !== "cotisation" || items.length === 0) return;
    setLoadingPlans(true);
    apiFetch<{ availablePlans: Plan[] }>("/api/cotisation/calculate", {
      method: "POST",
      body:   JSON.stringify({
        productIds:  items.map((i) => i.productId),
        totalAmount: subtotal,
      }),
    })
      .then((data) => {
        setPlans(data.availablePlans ?? []);
        setSelectedPlan(data.availablePlans?.[1] ?? data.availablePlans?.[0] ?? null);
      })
      .catch(() => {
        // Fallback plans locaux
        const fallback = [3, 6, 9, 12].map((m) => ({
          months:        m,
          monthlyAmount: Math.round(subtotal * 1.05 / m),
          totalWithFees: Math.round(subtotal * 1.05),
          interestRate:  5,
        }));
        setPlans(fallback);
        setSelectedPlan(fallback[1]);
      })
      .finally(() => setLoadingPlans(false));
  }, [paymentType]);

  // ── Redirection si panier vide ──
  if (items.length === 0) {
    return (
      <SafeAreaView style={styles.empty}>
        <Ionicons name="cart-outline" size={56} color={Colors.textMuted} />
        <Text style={styles.emptyTitle}>Panier vide</Text>
        <TouchableOpacity style={styles.emptyBtn} onPress={() => router.replace("/(tabs)/products")}>
          <Text style={styles.emptyBtnText}>Voir les produits</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  async function handleSubmit() {
    if (!address.trim() || !city.trim()) {
      Alert.alert("Adresse requise", "Veuillez remplir l'adresse et la ville de livraison.");
      return;
    }
    if (paymentType === "cotisation" && !selectedPlan) {
      Alert.alert("Plan requis", "Veuillez choisir un plan de cotisation.");
      return;
    }
    if (!token) {
      Alert.alert("Non connecté", "Veuillez vous connecter pour commander.");
      router.push("/(auth)/login");
      return;
    }

    setSubmitting(true);
    try {
      const body: any = {
        items:           items.map((i) => ({ productId: i.productId, quantity: i.quantity, price: i.price })),
        shippingAddress: address.trim(),
        shippingCity:    city.trim(),
        paymentType,
      };
      if (paymentType === "cotisation" && selectedPlan) {
        body.cotisationMonths = selectedPlan.months;
        body.paymentMode      = "MANUAL";
        body.frequency        = "MONTHLY";
      }

      const result = await apiFetch<any>("/api/orders/mobile", {
        method: "POST",
        token,
        body:   JSON.stringify(body),
      });

      clear(); // vider le panier

      if (paymentType === "immediate") {
        // Paiement carte via Stripe PaymentSheet
        router.replace({
          pathname: "/payment",
          params: {
            orderId:     result.orderId,
            amount:      String(grandTotal),
            description: `Commande #${result.orderId?.slice(-8).toUpperCase()}`,
            returnPath:  "/order-success",
          },
        } as any);
      } else {
        router.replace({
          pathname: "/order-success",
          params: {
            orderId:       result.orderId,
            type:          result.type,
            cotisationId:  result.cotisationId ?? "",
            monthlyAmount: String(result.monthlyAmount ?? 0),
            totalWithFees: String(result.totalWithFees ?? grandTotal),
          },
        } as any);
      }
    } catch (err: any) {
      Alert.alert("Erreur", err.message ?? "Impossible de créer la commande. Réessayez.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }} edges={["bottom"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>

          {/* ── 1. Récapitulatif articles ── */}
          <Section title="🛒 Articles" icon="cube-outline">
            {items.map((item) => (
              <View key={item.productId} style={styles.articleRow}>
                <Text style={styles.articleName} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.articleQty}>×{item.quantity}</Text>
                <Text style={styles.articlePrice}>{formatPrice(item.price * item.quantity)}</Text>
              </View>
            ))}
          </Section>

          {/* ── 2. Adresse de livraison ── */}
          <Section title="📦 Livraison" icon="location-outline">
            <Text style={styles.fieldLabel}>Adresse</Text>
            <TextInput
              style={styles.input}
              value={address}
              onChangeText={setAddress}
              placeholder="Rue, quartier, numéro..."
              placeholderTextColor={Colors.textMuted}
            />
            <Text style={[styles.fieldLabel, { marginTop: 12 }]}>Ville</Text>
            <TextInput
              style={styles.input}
              value={city}
              onChangeText={setCity}
              placeholder="Ex: Yaoundé, Douala..."
              placeholderTextColor={Colors.textMuted}
            />
            <View style={styles.infoRow}>
              <Ionicons name="information-circle-outline" size={14} color={Colors.textMuted} />
              <Text style={styles.infoText}>Livraison effectuée après paiement complet</Text>
            </View>
          </Section>

          {/* ── 3. Mode de paiement ── */}
          <Section title="💳 Mode de paiement" icon="wallet-outline">
            <View style={styles.toggleRow}>
              <PayToggle
                label="Paiement immédiat"
                sub="Régler en une fois"
                icon="flash-outline"
                active={paymentType === "immediate"}
                onPress={() => setPaymentType("immediate")}
              />
              <PayToggle
                label="Cotisation"
                sub="Payer en mensualités"
                icon="calendar-outline"
                active={paymentType === "cotisation"}
                onPress={() => setPaymentType("cotisation")}
              />
            </View>

            {/* Plans cotisation */}
            {paymentType === "cotisation" && (
              <View style={styles.plansSection}>
                {loadingPlans ? (
                  <ActivityIndicator color={Colors.primary} style={{ marginVertical: 16 }} />
                ) : (
                  <>
                    <Text style={styles.plansTitle}>Choisissez votre durée</Text>
                    {plans.map((plan) => (
                      <TouchableOpacity
                        key={plan.months}
                        style={[styles.planRow, selectedPlan?.months === plan.months && styles.planRowActive]}
                        onPress={() => setSelectedPlan(plan)}
                        activeOpacity={0.8}
                      >
                        <View style={[styles.planRadio, selectedPlan?.months === plan.months && styles.planRadioActive]}>
                          {selectedPlan?.months === plan.months && <View style={styles.planRadioDot} />}
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.planMonths}>{plan.months} mois</Text>
                          <Text style={styles.planDetail}>
                            {formatPrice(plan.monthlyAmount)}/mois · Total {formatPrice(plan.totalWithFees)} (frais {plan.interestRate}%)
                          </Text>
                        </View>
                        {selectedPlan?.months === plan.months && (
                          <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                        )}
                      </TouchableOpacity>
                    ))}
                    <View style={styles.cotisNote}>
                      <Ionicons name="calendar-outline" size={14} color={Colors.gold} />
                      <Text style={styles.cotisNoteText}>
                        La livraison sera effectuée après votre dernière mensualité.
                      </Text>
                    </View>
                  </>
                )}
              </View>
            )}

            {/* Info méthode de paiement */}
            {paymentType === "immediate" && (
              <View style={[styles.cotisNote, { marginTop: 12 }]}>
                <Ionicons name="phone-portrait-outline" size={14} color={Colors.gold} />
                <Text style={styles.cotisNoteText}>
                  Paiement par MTN MoMo ou Orange Money — vous recevrez les instructions par SMS.
                </Text>
              </View>
            )}
          </Section>

          {/* ── 4. Récapitulatif financier ── */}
          <Section title="🧾 Récapitulatif" icon="receipt-outline">
            <SummaryRow label="Sous-total"       value={formatPrice(subtotal)} />
            <SummaryRow label="Frais de livraison" value={formatPrice(SHIPPING)} />
            {paymentType === "cotisation" && selectedPlan && (
              <SummaryRow label={`Frais cotisation (${selectedPlan.interestRate}%)`} value={formatPrice(selectedPlan.totalWithFees - subtotal)} />
            )}
            <View style={styles.divider} />
            <SummaryRow
              label="Total"
              value={paymentType === "cotisation" && selectedPlan
                ? formatPrice(selectedPlan.totalWithFees + SHIPPING)
                : formatPrice(grandTotal)}
              bold
            />
            {paymentType === "cotisation" && selectedPlan && (
              <View style={styles.monthlyHighlight}>
                <Text style={styles.monthlyHighlightLabel}>Mensualité</Text>
                <Text style={styles.monthlyHighlightValue}>{formatPrice(selectedPlan.monthlyAmount)}<Text style={styles.monthlyHighlightSub}>/mois</Text></Text>
              </View>
            )}
          </Section>

          {/* ── Bouton confirmer ── */}
          <TouchableOpacity
            style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
            onPress={handleSubmit}
            disabled={submitting}
            activeOpacity={0.85}
          >
            {submitting
              ? <ActivityIndicator color="#fff" />
              : <>
                  <Ionicons name="checkmark-circle-outline" size={22} color="#fff" />
                  <Text style={styles.submitBtnText}>
                    {paymentType === "cotisation" ? "Confirmer la cotisation" : "Confirmer la commande"}
                  </Text>
                </>
            }
          </TouchableOpacity>

          <Text style={styles.terms}>
            En confirmant, vous acceptez nos conditions générales de vente.
          </Text>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ── Composants locaux ──────────────────────────────────────────────────────

function Section({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Ionicons name={icon as any} size={16} color={Colors.primary} />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

function PayToggle({ label, sub, icon, active, onPress }: { label: string; sub: string; icon: string; active: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity
      style={[styles.payToggle, active && styles.payToggleActive]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Ionicons name={icon as any} size={20} color={active ? Colors.primary : Colors.textMuted} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.payToggleLabel, active && { color: Colors.primary }]}>{label}</Text>
        <Text style={styles.payToggleSub}>{sub}</Text>
      </View>
      {active && <Ionicons name="checkmark-circle" size={18} color={Colors.primary} />}
    </TouchableOpacity>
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
  empty: { flex: 1, backgroundColor: Colors.bg, alignItems: "center", justifyContent: "center", gap: 16 },
  emptyTitle:   { fontSize: 18, fontWeight: "800", color: Colors.text },
  emptyBtn:     { backgroundColor: Colors.primary, paddingHorizontal: 28, paddingVertical: 14, borderRadius: 16 },
  emptyBtnText: { color: "#fff", fontWeight: "700", fontSize: 15 },

  section: {
    backgroundColor: Colors.bgCard,
    borderRadius: 18, padding: 16, marginBottom: 16,
    borderWidth: 1, borderColor: "rgba(184,134,11,0.1)",
  },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 14 },
  sectionTitle:  { fontSize: 14, fontWeight: "800", color: Colors.text },

  articleRow:   { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
  articleName:  { flex: 1, fontSize: 13, color: Colors.text, fontWeight: "600" },
  articleQty:   { fontSize: 12, color: Colors.textMuted },
  articlePrice: { fontSize: 13, fontWeight: "800", color: Colors.primary },

  fieldLabel: { fontSize: 12, fontWeight: "700", color: Colors.textMuted, marginBottom: 6 },
  input: {
    backgroundColor: Colors.bg,
    borderWidth: 1, borderColor: "rgba(184,134,11,0.2)",
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 14, color: Colors.text,
  },
  infoRow:  { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10 },
  infoText: { fontSize: 11, color: Colors.textMuted, flex: 1 },

  toggleRow: { flexDirection: "row", gap: 10, marginBottom: 4 },
  payToggle: {
    flex: 1, flexDirection: "row", alignItems: "center", gap: 8,
    borderRadius: 14, padding: 12,
    borderWidth: 1.5, borderColor: "rgba(184,134,11,0.15)",
    backgroundColor: Colors.bg,
  },
  payToggleActive:  { borderColor: Colors.primary, backgroundColor: Colors.green },
  payToggleLabel:   { fontSize: 12, fontWeight: "800", color: Colors.textLight },
  payToggleSub:     { fontSize: 10, color: Colors.textMuted, marginTop: 2 },

  plansSection: { marginTop: 14 },
  plansTitle:   { fontSize: 13, fontWeight: "700", color: Colors.textLight, marginBottom: 10 },
  planRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    padding: 12, borderRadius: 14, marginBottom: 8,
    borderWidth: 1.5, borderColor: "rgba(184,134,11,0.12)",
    backgroundColor: Colors.bg,
  },
  planRowActive:   { borderColor: Colors.primary, backgroundColor: Colors.green },
  planRadio:       { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: Colors.textMuted, alignItems: "center", justifyContent: "center" },
  planRadioActive: { borderColor: Colors.primary },
  planRadioDot:    { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.primary },
  planMonths:      { fontSize: 13, fontWeight: "800", color: Colors.text },
  planDetail:      { fontSize: 11, color: Colors.textMuted, marginTop: 2 },
  cotisNote: {
    flexDirection: "row", alignItems: "flex-start", gap: 8,
    backgroundColor: Colors.warningBg,
    borderRadius: 12, padding: 10, marginTop: 10,
  },
  cotisNoteText: { flex: 1, fontSize: 11, color: Colors.warning, lineHeight: 16 },

  divider:          { height: 1, backgroundColor: "rgba(184,134,11,0.12)", marginVertical: 10 },
  summaryRow:       { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  summaryLabel:     { fontSize: 13, color: Colors.textMuted },
  summaryLabelBold: { fontSize: 15, fontWeight: "800", color: Colors.text },
  summaryValue:     { fontSize: 13, color: Colors.text, fontWeight: "600" },
  summaryValueBold: { fontSize: 18, fontWeight: "900", color: Colors.accent },
  monthlyHighlight: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    backgroundColor: Colors.green,
    borderRadius: 12, padding: 12, marginTop: 10,
  },
  monthlyHighlightLabel: { fontSize: 13, fontWeight: "700", color: Colors.primary },
  monthlyHighlightValue: { fontSize: 22, fontWeight: "900", color: Colors.primary },
  monthlyHighlightSub:   { fontSize: 12, fontWeight: "400", color: Colors.textMuted },

  submitBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
    backgroundColor: Colors.primary,
    paddingVertical: 18, borderRadius: 18, marginTop: 8,
  },
  submitBtnText: { color: "#fff", fontSize: 16, fontWeight: "900" },
  terms:         { textAlign: "center", marginTop: 14, fontSize: 11, color: Colors.textMuted, lineHeight: 16 },
});
