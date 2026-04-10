import { Stack } from "expo-router";
import { Colors } from "@/constants/colors";

export default function VendorLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle:         { backgroundColor: Colors.bg },
        headerTintColor:     Colors.primary,
        headerShadowVisible: false,
        headerBackTitle:     "Retour",
        contentStyle:        { backgroundColor: Colors.bg },
      }}
    >
      <Stack.Screen name="index"    options={{ headerTitle: "Espace vendeur" }} />
      <Stack.Screen name="products" options={{ headerTitle: "Mes produits" }} />
    </Stack>
  );
}
