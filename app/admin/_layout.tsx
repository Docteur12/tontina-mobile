import { Stack } from "expo-router";
import { Colors } from "@/constants/colors";

export default function AdminLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle:         { backgroundColor: "#0D1A0D" },
        headerTintColor:     Colors.gold,
        headerShadowVisible: false,
        headerBackTitle:     "Retour",
        contentStyle:        { backgroundColor: Colors.bg },
      }}
    >
      <Stack.Screen name="index"       options={{ headerTitle: "Admin · Dashboard" }} />
      <Stack.Screen name="orders"      options={{ headerTitle: "Commandes" }} />
      <Stack.Screen name="cotisations" options={{ headerTitle: "Cotisations" }} />
      <Stack.Screen name="products"    options={{ headerTitle: "Produits" }} />
      <Stack.Screen name="vendors"     options={{ headerTitle: "Vendeurs" }} />
    </Stack>
  );
}
