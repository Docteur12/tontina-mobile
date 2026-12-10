/**
 * Tontina Market — application App Store / Play Store.
 *
 * POURQUOI UNE « COQUE » (décision du 10/12/2026). Le premier prototype natif (avril 2026)
 * réécrivait chaque écran : huit mois plus tard il n'avait ni packs, ni code PIN, ni
 * paiement à la livraison, ni librairie — le site avance trop vite pour être développé
 * deux fois. L'app affiche donc tontinamarket.com tel quel (toute nouveauté du site y
 * arrive sans republier) et n'ajoute que ce qu'un site ne sait pas faire :
 *
 *   1. notifications push (échéance, paiement reçu, colis en route…) ;
 *   2. liens qui ouvrent l'app (tontina://…, puis https://tontinamarket.com/… une fois
 *      les fichiers de vérification posés sur le site) ;
 *   3. partage natif, bouton retour Android, geste retour iOS, tirer pour rafraîchir ;
 *   4. écran hors-ligne propre, liens externes ouverts au bon endroit (src/liens.ts).
 *
 * DIALOGUE AVEC LE SITE (l'autre moitié : PontAppNative côté site) :
 *   site → app : window.ReactNativeWebView.postMessage(JSON) avec
 *                { type: "push:demander" } ou { type: "partager", url, titre?, texte? }
 *   app → site : événement « tm:app » sur window, detail = { type: "push:jeton", jeton }
 * Le site reconnaît l'app à son User-Agent (« TontinaApp/x.y.z »), cf. src/config.ts.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, KeyboardAvoidingView, Platform, Share, StyleSheet, View } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import * as Linking from "expo-linking";
import * as Notifications from "expo-notifications";
import * as SplashScreen from "expo-splash-screen";
import * as WebBrowser from "expo-web-browser";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import type { ShouldStartLoadRequest } from "react-native-webview/lib/WebViewTypes";

import { AGENT, COULEURS, SCHEMA, SITE_URL } from "./src/config";
import { EcranHorsLigne } from "./src/EcranHorsLigne";
import { destination, versSite, type Destination } from "./src/liens";
import { lienDeNotification, obtenirJetonPush } from "./src/push";

// L'écran de démarrage reste affiché jusqu'à ce que la première page soit là (ou en panne).
SplashScreen.preventAutoHideAsync().catch(() => {});

/** Filet : si le site ne répond pas du tout, on lève quand même l'écran de démarrage. */
const DELAI_MAX_DEMARRAGE_MS = 8000;

function versNous(lien: string | null | undefined): string | null {
  return versSite(lien, SITE_URL, SCHEMA);
}

function ouvrirDehors(url: string, ou: Exclude<Destination, "interne">) {
  if (ou === "navigateur") {
    WebBrowser.openBrowserAsync(url, { toolbarColor: COULEURS.haut, controlsColor: COULEURS.vert }).catch(() => {
      Linking.openURL(url).catch(() => {});
    });
  } else {
    Linking.openURL(url).catch(() => {});
  }
}

/** Page à ouvrir au lancement : celle de la notification ou du lien qui a lancé l'app, sinon l'accueil. */
function pageDeDepart(): string {
  let depuisNotification: string | null = null;
  try {
    depuisNotification = versNous(lienDeNotification(Notifications.getLastNotificationResponse()));
    Notifications.clearLastNotificationResponse(); // sinon elle rouvrirait la même page au lancement suivant
  } catch {
    /* module indisponible (Expo Go) : on démarre sur l'accueil */
  }
  return depuisNotification ?? versNous(Linking.getLinkingURL()) ?? SITE_URL;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Coque />
    </SafeAreaProvider>
  );
}

function Coque() {
  const marges = useSafeAreaInsets();
  const web = useRef<WebView<object>>(null);
  const peutReculer = useRef(false);
  const pret = useRef(false);
  const enPanne = useRef(false);
  const derniereNotification = useRef<string | null>(null);

  const [depart, setDepart] = useState(pageDeDepart);
  const [panne, setPanne] = useState(false);
  const [progression, setProgression] = useState(0);
  const [demarre, setDemarre] = useState(false);

  const signalerPanne = useCallback((oui: boolean) => {
    enPanne.current = oui;
    setPanne(oui);
  }, []);

  const leverDemarrage = useCallback(() => {
    setDemarre(true);
    SplashScreen.hide();
  }, []);

  useEffect(() => {
    const filet = setTimeout(leverDemarrage, DELAI_MAX_DEMARRAGE_MS);
    return () => clearTimeout(filet);
  }, [leverDemarrage]);

  /** Emmène le site sur une de ses pages (lien reçu de l'extérieur). */
  const aller = useCallback(
    (url: string) => {
      if (pret.current && !enPanne.current) {
        web.current?.injectJavaScript(`window.location.assign(${JSON.stringify(url)});true;`);
      } else {
        signalerPanne(false);
        setDepart(url);
      }
    },
    [signalerPanne],
  );

  const direAuSite = useCallback((detail: Record<string, unknown>) => {
    web.current?.injectJavaScript(
      `window.dispatchEvent(new CustomEvent("tm:app",{detail:${JSON.stringify(detail)}}));true;`,
    );
  }, []);

  // Lien tapé hors de l'app pendant qu'elle tourne (tontina://…, lien du site vérifié).
  useEffect(() => {
    const abonnement = Linking.addEventListener("url", ({ url }) => {
      const cible = versNous(url);
      if (cible) aller(cible);
    });
    return () => abonnement.remove();
  }, [aller]);

  // Notification touchée : on ouvre la page qu'elle désigne.
  useEffect(() => {
    const abonnement = Notifications.addNotificationResponseReceivedListener((reponse) => {
      const id = reponse.notification.request.identifier;
      if (derniereNotification.current === id) return; // certains téléphones la livrent deux fois
      derniereNotification.current = id;
      const cible = versNous(lienDeNotification(reponse));
      if (cible) aller(cible);
    });
    return () => abonnement.remove();
  }, [aller]);

  // Bouton retour d'Android : page précédente du site ; sur la première page, on quitte.
  useEffect(() => {
    const abonnement = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!peutReculer.current) return false;
      web.current?.goBack();
      return true;
    });
    return () => abonnement.remove();
  }, []);

  const filtrer = useCallback((requete: ShouldStartLoadRequest) => {
    // iOS consulte aussi pour les cadres internes d'une page : on ne s'occupe que de la page.
    if (Platform.OS === "ios" && !requete.isTopFrame) return true;
    const ou = destination(requete.url, SITE_URL);
    if (ou === "interne") return true;
    ouvrirDehors(requete.url, ou);
    return false;
  }, []);

  const surMessage = useCallback(
    async (e: WebViewMessageEvent) => {
      // Seules NOS pages ont le droit de parler à l'app.
      if (!versNous(e.nativeEvent.url)) return;
      let message: { type?: unknown; url?: unknown; titre?: unknown; texte?: unknown };
      try {
        message = JSON.parse(e.nativeEvent.data);
      } catch {
        return;
      }
      if (!message || typeof message !== "object") return;

      if (message.type === "push:demander") {
        const jeton = await obtenirJetonPush();
        if (jeton) direAuSite({ type: "push:jeton", jeton });
        return;
      }

      if (message.type === "partager" && typeof message.url === "string") {
        const texte = typeof message.texte === "string" ? message.texte : "";
        const titre = typeof message.titre === "string" ? message.titre : undefined;
        Share.share(
          Platform.OS === "ios"
            ? { url: message.url, message: texte || undefined }
            : { message: [texte, message.url].filter(Boolean).join("\n"), title: titre },
        ).catch(() => {});
      }
    },
    [direAuSite],
  );

  const reessayer = useCallback(() => {
    signalerPanne(false);
    web.current?.reload();
  }, [signalerPanne]);

  return (
    <View style={styles.racine}>
      <StatusBar style="dark" />
      <View style={{ height: marges.top, backgroundColor: COULEURS.haut }} />

      {/* Android dessine sous le clavier : sans ceci, un champ en bas de page reste caché. iOS s'en charge seul. */}
      <KeyboardAvoidingView style={styles.corps} behavior={Platform.OS === "android" ? "padding" : undefined}>
        {/* <object> : le type de la bibliothèque exige un paramètre, sinon ses props valent « never ». */}
        <WebView<object>
          ref={web}
          source={{ uri: depart }}
          style={styles.web}
          applicationNameForUserAgent={AGENT}
          // Tout passe par `filtrer` (tel:, whatsapp:, autres sites…), rien n'est décidé ailleurs.
          originWhitelist={["*"]}
          onShouldStartLoadWithRequest={filtrer}
          setSupportMultipleWindows={false}
          onMessage={surMessage}
          onLoadStart={(e) => {
            peutReculer.current = e.nativeEvent.canGoBack;
          }}
          onNavigationStateChange={(etat) => {
            peutReculer.current = etat.canGoBack;
          }}
          onLoadProgress={(e) => setProgression(e.nativeEvent.progress)}
          onLoadEnd={() => {
            pret.current = true;
            leverDemarrage();
          }}
          onError={() => {
            signalerPanne(true);
            leverDemarrage();
          }}
          onHttpError={(e) => {
            if (e.nativeEvent.statusCode >= 500) {
              signalerPanne(true);
              leverDemarrage();
            }
          }}
          // Le système a tué le moteur web (mémoire) : sans rechargement, écran blanc définitif.
          onRenderProcessGone={() => web.current?.reload()}
          onContentProcessDidTerminate={() => web.current?.reload()}
          renderError={() => <View style={styles.vide} />}
          sharedCookiesEnabled
          allowsBackForwardNavigationGestures
          allowsInlineMediaPlayback
          pullToRefreshEnabled
          geolocationEnabled
          mediaCapturePermissionGrantType="grantIfSameHostElsePrompt"
          decelerationRate="normal"
          overScrollMode="never"
          textZoom={100}
          downloadingMessage="Téléchargement en cours…"
          lackPermissionToDownloadMessage="Autorisez l'accès aux fichiers pour télécharger."
          webviewDebuggingEnabled={__DEV__}
        />

        {demarre && !panne && progression > 0 && progression < 1 ? (
          <View pointerEvents="none" style={[styles.barre, { width: `${Math.round(progression * 100)}%` }]} />
        ) : null}

        {panne ? <EcranHorsLigne onReessayer={reessayer} /> : null}
      </KeyboardAvoidingView>

      <View style={{ height: marges.bottom, backgroundColor: COULEURS.bas }} />
    </View>
  );
}

const styles = StyleSheet.create({
  racine: { flex: 1, backgroundColor: COULEURS.fond },
  corps: { flex: 1 },
  web: { flex: 1, backgroundColor: COULEURS.fond },
  vide: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: COULEURS.fond },
  barre: { position: "absolute", top: 0, left: 0, height: 3, backgroundColor: COULEURS.orange },
});
