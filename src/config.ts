/**
 * Réglages de la coque — UN seul endroit.
 *
 * L'application n'a pas d'écrans à elle : elle affiche tontinamarket.com et ajoute autour
 * ce qu'un site ne sait pas faire (notifications, liens qui ouvrent l'app, partage natif).
 * Tout ce qui dit « quel site », « quelle version » ou « quelles couleurs autour » vit ici.
 *
 * Pour tester contre un serveur local : EXPO_PUBLIC_SITE_URL=http://192.168.x.x:3000
 * dans un fichier .env.local (jamais commité), puis `npx expo start`.
 */
import Constants from "expo-constants";
import { Platform } from "react-native";

const extra = (Constants.expoConfig?.extra ?? {}) as { siteUrl?: string; eas?: { projectId?: string } };

/** Adresse du site, sans barre finale. */
export const SITE_URL = (process.env.EXPO_PUBLIC_SITE_URL || extra.siteUrl || "https://tontinamarket.com").replace(/\/+$/, "");

export const VERSION = Constants.expoConfig?.version ?? "1.0.0";

/**
 * Ajouté à la fin du User-Agent du navigateur embarqué. C'est par là que le site sait
 * qu'il tourne dans l'app (cf. src/lib/app-native.ts côté site) — ne pas changer le
 * préfixe « TontinaApp/ » sans changer le site en même temps.
 */
export const AGENT = `TontinaApp/${VERSION} (${Platform.OS})`;

/** Identifiant du projet chez Expo, écrit dans app.json par `eas init`. Sans lui, pas de notifications. */
export const PROJET_EAS: string | undefined = extra.eas?.projectId ?? Constants.easConfig?.projectId;

/** Schéma propre à l'app : tontina://packs ouvre /packs. */
export const SCHEMA = "tontina";

/** Couleurs des bandes système, accordées au site : en-tête crème, barre d'onglets blanche. */
export const COULEURS = {
  haut: "#EDE4D2",
  bas: "#FFFFFF",
  fond: "#EDE4D2",
  vert: "#2D6A2D",
  orange: "#E07B20",
  texte: "#1A1208",
  texteDoux: "#5B5247",
};
