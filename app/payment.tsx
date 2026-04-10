import { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, ActivityIndicator, Alert, TouchableOpacity,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useStripe } from "@stripe/stripe-react-native";
import Constants from "expo-constants";
import { Colors } from "@/constants/colors";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { formatPrice } from "@/lib/utils";

export default function PaymentScreen() {
  const router   = useRouter();
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  const { token } = useAuthStore();

  const {
    orderId, amount, cotisationId, echeanceId, description, returnPath,
  } = useLocalSearchParams<{
    orderId:     string;
    amount:      string;
    cotisationId?: string;
    echeanceId?:   string;
    description?:  string;
    returnPath?:   string;
  }>();

  const [ready,   setReady]   = useState(false);
  const [loading, setLoading] = useState(true);
  const [paying,  setPaying]  = useState(false);

  const amountNum = Number(amount);

  useEffect(() => {
    initSheet();
  }, []);

  async function initSheet() {
    setLoading(true);
    try {
      // 1. Créer le PaymentIntent côté backend
      const { clientSecret, publishableKey } =
        await apiFetch<{ clientSecret: string; publishableKey: string }>(
          "/api/payment/mobile/intent",
          {
            method: "POST",
            token:  token ?? undefined,
            body:   JSON.stringify({
              amount:      amountNum,
              orderId,
              cotisationId: cotisationId ?? null,
              echeanceId:   echeanceId   ?? null,
              description:  description  ?? "Paiement CotisShop",
            }),
          }
        );

      // Utiliser la clé retournée par le backend (ou la config)
      const stripeKey = publishableKey
        ?? (Constants.expoConfig?.extra?.stripePublishableKey as string);

      // 2. Initialiser le PaymentSheet
      const { error } = await initPaymentSheet({
        merchantDisplayName:       "CotisShop",
        paymentIntentClientSecret:  clientSecret,
        style:                     "alwaysLight",
        googlePay: {
          merchantCountryCode: "CM",
          currencyCode:        "XAF",
          testEnv:             true,
        },
        applePay: {
          merchantCountryCode: "CM",
        },
        appearance: {
          colors: {
            primary:    "#2D6A2D",
            background: "#FDF8F0",
          },
        },
      });

      if (error) {
        Alert.alert("Erreur Stripe", error.message);
        router.back();
        return;
      }

      setReady(true);
    } catch (err: any) {
      Alert.alert("Erreur", err.message ?? "Impossible d'initialiser le paiement.");
      router.back();
    } finally {
      setLoading(false);
    }
  }

  async function handlePay() {
    if (!ready) return;
    setPaying(true);
    try {
      const { error } = await presentPaymentSheet();

      if (error) {
        if (error.code !== "Canceled") {
          Alert.alert("Paiement échoué", error.message);
        }
        return;
      }

      // Paiement réussi
      const dest = returnPath ?? "/order-success";
      router.replace({
        pathname: dest as any,
        params: {
          orderId,
          type:  "immediate",
          totalWithFees: amount,
          monthlyAmount: "0",
        },
      });
    } finally {
      setPaying(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>
      <View style={styles.container}>

        {/* Icône */}
        <View style={styles.iconBox}>
          <Ionicons name="card-outline" size={48} color={Colors.primary} />
        </View>

        <Text style={styles.title}>Paiement sécurisé</Text>
        <Text style={styles.subtitle}>Commande #{orderId?.slice(-8).toUpperCase()}</Text>

        {/* Montant */}
        <View style={styles.amountBox}>
          <Text style={styles.amountLabel}>Montant à payer</Text>
          <Text style={styles.amountValue}>{formatPrice(amountNum)}</Text>
        </View>

        {/* Info méthodes */}
        <View style={styles.methodsRow}>
          {["Visa", "Mastercard", "Google Pay", "Apple Pay"].map((m) => (
            <View key={m} style={styles.methodBadge}>
              <Text style={styles.methodText}>{m}</Text>
            </View>
          ))}
        </View>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator color={Colors.primary} size="large" />
            <Text style={styles.loadingText}>Préparation du paiement...</Text>
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.payBtn, (!ready || paying) && { opacity: 0.6 }]}
            onPress={handlePay}
            disabled={!ready || paying}
            activeOpacity={0.85}
          >
            {paying ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="lock-closed-outline" size={18} color="#fff" />
                <Text style={styles.payBtnText}>Payer {formatPrice(amountNum)}</Text>
              </>
            )}
          </TouchableOpacity>
        )}

        <TouchableOpacity style={styles.cancelLink} onPress={() => router.back()}>
          <Text style={styles.cancelText}>Annuler</Text>
        </TouchableOpacity>

        <View style={styles.secureRow}>
          <Ionicons name="shield-checkmark-outline" size={13} color={Colors.textMuted} />
          <Text style={styles.secureText}>Paiement sécurisé par Stripe</Text>
        </View>

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container:    { flex: 1, alignItems: "center", justifyContent: "center", padding: 32 },
  iconBox:      { width: 80, height: 80, borderRadius: 20, backgroundColor: Colors.green, alignItems: "center", justifyContent: "center", marginBottom: 20 },
  title:        { fontSize: 24, fontWeight: "900", color: Colors.text, marginBottom: 4 },
  subtitle:     { fontSize: 13, color: Colors.textMuted, fontWeight: "700", letterSpacing: 0.5, marginBottom: 28 },
  amountBox:    { backgroundColor: Colors.bgCard, borderRadius: 18, padding: 20, width: "100%", alignItems: "center", marginBottom: 20, borderWidth: 1, borderColor: "rgba(184,134,11,0.15)" },
  amountLabel:  { fontSize: 12, color: Colors.textMuted, fontWeight: "600", marginBottom: 6 },
  amountValue:  { fontSize: 36, fontWeight: "900", color: Colors.accent },
  methodsRow:   { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center", marginBottom: 32 },
  methodBadge:  { backgroundColor: Colors.bgCard, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: "rgba(184,134,11,0.12)" },
  methodText:   { fontSize: 11, color: Colors.textMuted, fontWeight: "600" },
  loadingBox:   { alignItems: "center", gap: 12, marginBottom: 20 },
  loadingText:  { fontSize: 14, color: Colors.textMuted },
  payBtn:       { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, backgroundColor: Colors.primary, paddingVertical: 18, paddingHorizontal: 40, borderRadius: 18, width: "100%", marginBottom: 16 },
  payBtnText:   { color: "#fff", fontSize: 17, fontWeight: "900" },
  cancelLink:   { paddingVertical: 12, marginBottom: 16 },
  cancelText:   { fontSize: 14, color: Colors.textMuted, fontWeight: "600" },
  secureRow:    { flexDirection: "row", alignItems: "center", gap: 6 },
  secureText:   { fontSize: 11, color: Colors.textMuted },
});
