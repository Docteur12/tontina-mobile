import { useEffect, useState } from "react";
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";

interface Notif {
  id:        string;
  title:     string;
  message:   string;
  type:      string;
  isRead:    boolean;
  createdAt: string;
}

const TYPE_ICON: Record<string, { icon: string; color: string }> = {
  ORDER_CONFIRMED:   { icon: "checkmark-circle-outline", color: Colors.success },
  PAYMENT_RECEIVED:  { icon: "cash-outline",             color: Colors.primary },
  COTISATION_LATE:   { icon: "warning-outline",          color: Colors.warning },
  DELIVERY_ASSIGNED: { icon: "bicycle-outline",          color: Colors.accent },
  WELCOME:           { icon: "hand-left-outline",        color: Colors.gold },
};

export default function NotificationsScreen() {
  const token                     = useAuthStore((s) => s.token);
  const [notifs,   setNotifs]     = useState<Notif[]>([]);
  const [loading,  setLoading]    = useState(true);

  useEffect(() => {
    if (!token) { setLoading(false); return; }
    apiFetch<Notif[]>("/api/notifications", { token })
      .then(setNotifs)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [token]);

  async function markAllRead() {
    if (!token) return;
    await apiFetch("/api/notifications/read-all", { method: "POST", token }).catch(console.error);
    setNotifs((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }

  const unread = notifs.filter((n) => !n.isRead).length;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>
      <View style={styles.header}>
        <Text style={styles.title}>Notifications</Text>
        {unread > 0 && (
          <TouchableOpacity onPress={markAllRead}>
            <Text style={styles.markAll}>Tout lire</Text>
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <ActivityIndicator color={Colors.primary} style={{ marginTop: 40 }} />
      ) : notifs.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="notifications-off-outline" size={48} color={Colors.textMuted} />
          <Text style={styles.emptyText}>Aucune notification</Text>
        </View>
      ) : (
        <FlatList
          data={notifs}
          keyExtractor={(n) => n.id}
          contentContainerStyle={{ padding: 16, gap: 10 }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const cfg = TYPE_ICON[item.type] ?? { icon: "ellipse-outline", color: Colors.textMuted };
            return (
              <View style={[styles.card, !item.isRead && styles.cardUnread]}>
                <View style={[styles.iconBox, { backgroundColor: cfg.color + "20" }]}>
                  <Ionicons name={cfg.icon as any} size={22} color={cfg.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.notifTitle}>{item.title}</Text>
                  <Text style={styles.notifMsg}>{item.message}</Text>
                  <Text style={styles.notifDate}>
                    {new Date(item.createdAt).toLocaleDateString("fr-FR", {
                      day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
                    })}
                  </Text>
                </View>
                {!item.isRead && <View style={styles.dot} />}
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header:     { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, paddingBottom: 8 },
  title:      { fontSize: 24, fontWeight: "900", color: Colors.text },
  markAll:    { fontSize: 13, fontWeight: "700", color: Colors.primary },
  empty:      { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  emptyText:  { fontSize: 16, color: Colors.textMuted },
  card: {
    flexDirection:    "row",
    alignItems:       "flex-start",
    gap:              12,
    backgroundColor:  Colors.bgCard,
    borderRadius:     16,
    padding:          14,
    borderWidth:      1,
    borderColor:      "rgba(184,134,11,0.08)",
  },
  cardUnread: { borderColor: Colors.gold + "40", backgroundColor: Colors.bgLight },
  iconBox:    { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  notifTitle: { fontSize: 14, fontWeight: "700", color: Colors.text, marginBottom: 2 },
  notifMsg:   { fontSize: 12, color: Colors.textMuted, lineHeight: 17 },
  notifDate:  { fontSize: 10, color: Colors.textMuted, marginTop: 6 },
  dot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: Colors.gold,
    marginTop: 6,
  },
});
