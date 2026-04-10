import { Stack } from "expo-router";
import { Colors } from "@/constants/colors";

export default function LivreurLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle:         { backgroundColor: Colors.bg },
        headerTintColor:     Colors.primary,
        headerShadowVisible: false,
        contentStyle:        { backgroundColor: Colors.bg },
      }}
    >
      <Stack.Screen name="index" options={{ headerTitle: "Mes livraisons" }} />
    </Stack>
  );
}
