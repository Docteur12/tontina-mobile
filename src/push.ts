/**
 * Notifications push — la raison d'être n° 1 de l'app par rapport au site.
 *
 * Le serveur sait déjà envoyer (src/lib/expo-push.ts côté site, appelé par chaque
 * `notify*`) : il lui manque seulement l'adresse de ce téléphone, le « jeton ». Ce module
 * l'obtient. Il ne l'envoie PAS lui-même : l'app n'a pas de session à elle, c'est la page
 * web (connectée par son cookie) qui le remet au serveur — cf. App.tsx, message
 * « push:demander », et PontAppNative côté site.
 *
 * On ne demande la permission qu'à ce moment-là, donc après connexion : une demande au
 * tout premier écran est refusée par la plupart des gens, et un refus est définitif.
 *
 * Renvoie null sans bruit quand ce n'est pas possible : simulateur, permission refusée,
 * projet Expo pas encore créé (`eas init`), ou Expo Go sur Android (les push distants
 * n'y existent plus — il faut un build de développement).
 */
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { COULEURS, PROJET_EAS } from "./config";

/** App ouverte au premier plan : on montre quand même la notification. */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function obtenirJetonPush(): Promise<string | null> {
  try {
    if (!Device.isDevice || !PROJET_EAS) return null;

    // Android 13+ n'affiche la demande de permission qu'une fois un canal créé.
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "Commandes et cotisations",
        importance: Notifications.AndroidImportance.HIGH,
        lightColor: COULEURS.vert,
      });
    }

    let { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") ({ status } = await Notifications.requestPermissionsAsync());
    if (status !== "granted") return null;

    const { data } = await Notifications.getExpoPushTokenAsync({ projectId: PROJET_EAS });
    return data;
  } catch {
    return null; // hors ligne, service indisponible… on réessaiera à la prochaine ouverture
  }
}

/** Le lien porté par une notification (champ `link` posé par le serveur), s'il y en a un. */
export function lienDeNotification(reponse: Notifications.NotificationResponse | null | undefined): string | null {
  const data = reponse?.notification.request.content.data as Record<string, unknown> | undefined;
  const lien = data?.link;
  return typeof lien === "string" && lien ? lien : null;
}
