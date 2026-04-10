import { Stack } from "expo-router";
import { Colors } from "@/constants/colors";

export default function DashboardLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle:        { backgroundColor: Colors.bg },
        headerTintColor:    Colors.primary,
        headerShadowVisible: false,
        headerBackTitle:    "Retour",
        contentStyle:       { backgroundColor: Colors.bg },
      }}
    >
      <Stack.Screen name="index"   options={{ headerTitle: "Mon espace" }} />
      <Stack.Screen name="profile" options={{ headerTitle: "Mon profil" }} />
      <Stack.Screen name="orders"  options={{ headerTitle: "Mes commandes" }} />
      <Stack.Screen name="cotisations/index" options={{ headerTitle: "Mes cotisations" }} />
      <Stack.Screen name="cotisations/[id]"  options={{ headerTitle: "Détail cotisation" }} />
    </Stack>
  );
}
