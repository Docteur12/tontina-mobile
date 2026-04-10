import { useEffect } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, View } from "react-native";
import { StripeProvider } from "@stripe/stripe-react-native";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { useAuthStore } from "@/store/auth";
import { Colors } from "@/constants/colors";
import { registerPushToken } from "@/lib/push-notifications";

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, token, loading, loadSession } = useAuthStore();
  const segments  = useSegments();
  const router    = useRouter();

  useEffect(() => {
    loadSession();
  }, []);

  // Register push token whenever the user session is established
  useEffect(() => {
    if (user && token) {
      registerPushToken(token).catch(console.error);
    }
  }, [user?.id]);

  useEffect(() => {
    if (loading) return;

    const inAuth = segments[0] === "(auth)";

    if (!user && !inAuth) {
      // Non connecté → login
      router.replace("/(auth)/login");
    } else if (user && inAuth) {
      // Connecté → rediriger selon le rôle
      router.replace(getRoleHome(user.role));
    }
  }, [user, loading, segments]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: Colors.bg }}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    );
  }

  return <>{children}</>;
}

function getRoleHome(role: string): string {
  switch (role) {
    case "ADMIN":
    case "CAISSIER":
    case "GESTIONNAIRE_STOCK":
    case "SECRETAIRE":
    case "TECHNICIEN":
      return "/admin";
    case "VENDOR":
      return "/vendor";
    case "LIVREUR":
      return "/livreur";
    default:
      return "/(tabs)";
  }
}

export default function RootLayout() {
  const router = useRouter();

  // Deep-link into app when user taps a push notification
  useEffect(() => {
    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as any;
      if (data?.link) {
        router.push(data.link as any);
      }
    });
    return () => responseSub.remove();
  }, []);

  const stripeKey =
    (Constants.expoConfig?.extra?.stripePublishableKey as string) ?? "";

  return (
    <StripeProvider
      publishableKey={stripeKey}
      merchantIdentifier="merchant.com.tontinamarket.app"
    >
      <AuthGuard>
        <StatusBar style="light" backgroundColor="#0D1A0D" />
        <Stack screenOptions={{ headerShown: false }}>
          {/* Auth */}
          <Stack.Screen name="(auth)" />
          {/* Tabs publics + client */}
          <Stack.Screen name="(tabs)" />
          {/* Détail produit */}
          <Stack.Screen
            name="product/[slug]"
            options={{
              headerShown:        true,
              headerTitle:        "",
              headerBackTitle:    "Retour",
              headerStyle:        { backgroundColor: "#EDE4D2" },
              headerTintColor:    Colors.primary,
              headerShadowVisible: false,
            }}
          />
          {/* Dashboard client */}
          <Stack.Screen name="dashboard" />
          {/* Vendor */}
          <Stack.Screen name="vendor" />
          {/* Admin */}
          <Stack.Screen name="admin" />
          {/* Livreur */}
          <Stack.Screen name="livreur" />
          {/* Succès commande */}
          <Stack.Screen
            name="order-success"
            options={{ headerShown: false, gestureEnabled: false }}
          />
          {/* Checkout */}
          <Stack.Screen
            name="checkout"
            options={{
              headerShown:        true,
              headerTitle:        "Passer commande",
              headerStyle:        { backgroundColor: Colors.bg },
              headerTintColor:    Colors.primary,
              headerShadowVisible: false,
              headerBackTitle:    "Panier",
            }}
          />
          {/* Paiement Stripe */}
          <Stack.Screen
            name="payment"
            options={{
              headerShown:        true,
              headerTitle:        "Paiement",
              headerStyle:        { backgroundColor: Colors.bg },
              headerTintColor:    Colors.primary,
              headerShadowVisible: false,
              headerBackTitle:    "Commande",
            }}
          />
        </Stack>
      </AuthGuard>
    </StripeProvider>
  );
}
