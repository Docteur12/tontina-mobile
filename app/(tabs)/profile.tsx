import {
  View, Text, TouchableOpacity, StyleSheet, Alert, ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Colors } from "@/constants/colors";
import { useAuthStore } from "@/store/auth";
import { unregisterPushToken } from "@/lib/push-notifications";

export default function ProfileScreen() {
  const router                      = useRouter();
  const { user, token, clearSession } = useAuthStore();

  function handleLogout() {
    Alert.alert("Déconnexion", "Voulez-vous vous déconnecter ?", [
      { text: "Annuler", style: "cancel" },
      {
        text: "Déconnecter", style: "destructive",
        onPress: async () => {
          if (token) await unregisterPushToken(token).catch(console.error);
          await clearSession();
          router.replace("/(auth)/login");
        },
      },
    ]);
  }

  // ── Non connecté ──
  if (!user) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Mon compte</Text>
        </View>
        <View style={styles.guestSection}>
          <View style={styles.avatar}>
            <Text style={{ fontSize: 32 }}>👤</Text>
          </View>
          <Text style={styles.avatarName}>Non connecté</Text>
          <Text style={styles.avatarSub}>Connectez-vous pour accéder à vos commandes</Text>
          <TouchableOpacity style={styles.loginBtn} onPress={() => router.push("/(auth)/login")}>
            <Text style={styles.loginBtnText}>Se connecter</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.loginBtn, { backgroundColor: "transparent", borderWidth: 1, borderColor: Colors.primary, marginTop: 10 }]}
            onPress={() => router.push("/(auth)/register")}
          >
            <Text style={[styles.loginBtnText, { color: Colors.primary }]}>Créer un compte</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── Connecté ──
  const MENU = getMenuByRole(user.role);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Mon compte</Text>
        </View>

        {/* Avatar */}
        <View style={styles.avatarSection}>
          <View style={styles.avatar}>
            <Text style={{ fontSize: 32 }}>
              {user.role === "ADMIN" ? "🛡️" : user.role === "VENDOR" ? "🏪" : user.role === "LIVREUR" ? "🚴" : "👤"}
            </Text>
          </View>
          <Text style={styles.avatarName}>{user.name}</Text>
          <Text style={styles.avatarSub}>{user.email}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>{ROLE_LABEL[user.role] ?? user.role}</Text>
          </View>
        </View>

        {/* Menu */}
        <View style={styles.menu}>
          {MENU.map((item, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.menuItem, i < MENU.length - 1 && styles.menuBorder]}
              onPress={() => router.push(item.href as any)}
              activeOpacity={0.7}
            >
              <View style={styles.menuIcon}>
                <Ionicons name={item.icon as any} size={20} color={Colors.primary} />
              </View>
              <Text style={styles.menuLabel}>{item.label}</Text>
              <View style={{ flex: 1 }} />
              <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
            </TouchableOpacity>
          ))}
        </View>

        {/* Déconnexion */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color={Colors.danger} />
          <Text style={styles.logoutText}>Se déconnecter</Text>
        </TouchableOpacity>

        <Text style={styles.version}>CotisShop v1.0.0 · Cameroun 🇨🇲</Text>
        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const ROLE_LABEL: Record<string, string> = {
  CLIENT:             "Client",
  VENDOR:             "Vendeur",
  ADMIN:              "Administrateur",
  LIVREUR:            "Livreur",
  GESTIONNAIRE_STOCK: "Gestionnaire Stock",
  CAISSIER:           "Caissier",
  TECHNICIEN:         "Technicien",
  SECRETAIRE:         "Secrétaire",
};

function getMenuByRole(role: string) {
  const base = [
    { icon: "person-outline",    label: "Mon profil",        href: "/dashboard/profile" },
    { icon: "receipt-outline",   label: "Mes cotisations",   href: "/dashboard/cotisations" },
    { icon: "cube-outline",      label: "Mes commandes",     href: "/dashboard/orders" },
  ];
  if (role === "VENDOR") {
    return [
      { icon: "storefront-outline", label: "Tableau vendeur",  href: "/vendor" },
      { icon: "cube-outline",       label: "Mes produits",     href: "/vendor/products" },
      ...base,
    ];
  }
  if (role === "ADMIN" || role === "CAISSIER" || role === "GESTIONNAIRE_STOCK") {
    return [
      { icon: "shield-outline",     label: "Dashboard admin",  href: "/admin" },
      ...base,
    ];
  }
  if (role === "LIVREUR") {
    return [
      { icon: "bicycle-outline",    label: "Mes livraisons",   href: "/livreur" },
      { icon: "person-outline",     label: "Mon profil",       href: "/dashboard/profile" },
    ];
  }
  return base;
}

const styles = StyleSheet.create({
  header:      { padding: 20, paddingBottom: 8 },
  headerTitle: { fontSize: 24, fontWeight: "900", color: Colors.text },
  guestSection: { alignItems: "center", paddingVertical: 40, paddingHorizontal: 24 },
  avatarSection: { alignItems: "center", paddingVertical: 24 },
  avatar: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: Colors.green,
    alignItems: "center", justifyContent: "center",
    marginBottom: 12,
    borderWidth: 3, borderColor: Colors.primary,
  },
  avatarName:  { fontSize: 18, fontWeight: "800", color: Colors.text },
  avatarSub:   { fontSize: 13, color: Colors.textMuted, marginTop: 4 },
  roleBadge: {
    marginTop: 10,
    backgroundColor: Colors.green,
    borderRadius: 100,
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: Colors.primary + "40",
  },
  roleBadgeText: { fontSize: 12, fontWeight: "700", color: Colors.primary },
  loginBtn: {
    marginTop: 16,
    backgroundColor: Colors.primary,
    paddingHorizontal: 32, paddingVertical: 12,
    borderRadius: 14,
    width: "100%",
    alignItems: "center",
  },
  loginBtnText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  menu: {
    marginHorizontal: 16,
    backgroundColor: Colors.bgCard,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(184,134,11,0.12)",
    overflow: "hidden",
    marginBottom: 16,
  },
  menuItem:   { flexDirection: "row", alignItems: "center", gap: 12, padding: 16 },
  menuBorder: { borderBottomWidth: 1, borderBottomColor: "rgba(184,134,11,0.08)" },
  menuIcon: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: Colors.green,
    alignItems: "center", justifyContent: "center",
  },
  menuLabel:   { fontSize: 14, fontWeight: "600", color: Colors.text },
  logoutBtn: {
    flexDirection: "row", alignItems: "center", gap: 10,
    marginHorizontal: 16, marginBottom: 8,
    backgroundColor: Colors.dangerBg,
    borderRadius: 14, padding: 14,
  },
  logoutText:  { fontSize: 14, fontWeight: "700", color: Colors.danger },
  version:     { textAlign: "center", marginTop: 12, fontSize: 12, color: Colors.textMuted },
});
