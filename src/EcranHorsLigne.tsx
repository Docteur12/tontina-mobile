/**
 * Écran « pas de connexion » — à la place de la page d'erreur brute du navigateur embarqué
 * (« net::ERR_INTERNET_DISCONNECTED »), incompréhensible et sans bouton pour réessayer.
 * Affiché aussi quand le site répond par une panne (5xx), par exemple pendant un déploiement.
 */
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { COULEURS } from "./config";

export function EcranHorsLigne({ onReessayer }: { onReessayer: () => void }) {
  return (
    <View style={styles.page}>
      <Image source={require("../assets/android-icon-foreground.png")} style={styles.logo} resizeMode="contain" />
      <Text style={styles.titre}>Connexion impossible</Text>
      <Text style={styles.texte}>
        Vérifiez votre connexion Internet, puis réessayez.{"\n"}
        Check your Internet connection, then try again.
      </Text>
      <Pressable
        onPress={onReessayer}
        accessibilityRole="button"
        style={({ pressed }) => [styles.bouton, pressed && styles.boutonAppuye]}
      >
        <Text style={styles.boutonTexte}>Réessayer · Retry</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: COULEURS.fond,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  logo: { width: 150, height: 150, marginBottom: 8 },
  titre: { fontSize: 22, fontWeight: "800", color: COULEURS.texte, marginBottom: 10, textAlign: "center" },
  texte: { fontSize: 15, lineHeight: 22, color: COULEURS.texteDoux, textAlign: "center", marginBottom: 28 },
  bouton: { backgroundColor: COULEURS.vert, paddingHorizontal: 28, paddingVertical: 14, borderRadius: 999 },
  boutonAppuye: { opacity: 0.8 },
  boutonTexte: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
});
