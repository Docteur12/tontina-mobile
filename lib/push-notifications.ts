import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import { Platform } from "react-native";
import { apiFetch } from "@/lib/api";

// Comportement des notifications quand l'app est au premier plan
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge:  true,
  }),
});

/**
 * Demande la permission et enregistre le token Expo push.
 * À appeler une fois après que l'utilisateur est connecté.
 */
export async function registerPushToken(authToken: string): Promise<string | null> {
  // Les push ne fonctionnent que sur device physique
  if (!Device.isDevice) {
    console.log("[Push] Simulateur détecté — notifications désactivées");
    return null;
  }

  // Vérifier / demander la permission
  const { status: existing } = await Notifications.getPermissionsAsync();
  let finalStatus = existing;

  if (existing !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    console.log("[Push] Permission refusée");
    return null;
  }

  // Canal Android
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name:       "CotisShop",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor:  "#2D6A2D",
      sound:       "default",
    });
  }

  // Obtenir le token Expo
  const tokenData = await Notifications.getExpoPushTokenAsync({
    projectId: "tontina-mobile", // correspond au slug dans app.json
  });
  const expoPushToken = tokenData.data;

  // Enregistrer sur le backend
  await apiFetch("/api/user/mobile/push-token", {
    method: "POST",
    token:  authToken,
    body:   JSON.stringify({ token: expoPushToken }),
  }).catch(console.error);

  console.log("[Push] Token enregistré :", expoPushToken);
  return expoPushToken;
}

/**
 * Supprime le token push (à appeler à la déconnexion).
 */
export async function unregisterPushToken(authToken: string): Promise<void> {
  await apiFetch("/api/user/mobile/push-token", {
    method: "DELETE",
    token:  authToken,
  }).catch(console.error);
}

/**
 * Retourne le badge count actuel.
 */
export async function getBadgeCount(): Promise<number> {
  return Notifications.getBadgeCountAsync();
}

/**
 * Réinitialise le badge (à appeler quand l'utilisateur ouvre les notifications).
 */
export async function clearBadge(): Promise<void> {
  await Notifications.setBadgeCountAsync(0);
}
