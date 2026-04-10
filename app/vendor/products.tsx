import { useEffect, useState } from "react";
import { View, Text, FlatList, StyleSheet, ActivityIndicator, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { apiFetch } from "@/lib/api";
import { useAuthStore } from "@/store/auth";
import { formatPrice } from "@/lib/utils";

interface Product {
  id: string; name: string; price: number; stock: number;
  isActive: boolean; images: string[]; slug: string;
}

export default function VendorProducts() {
  const token = useAuthStore((s) => s.token);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    apiFetch<{ products: Product[] }>("/api/vendor/mobile/stats", { token: token ?? undefined })
      .then((d) => setProducts(d.products))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }} edges={["bottom"]}>
      {loading ? (
        <ActivityIndicator color={Colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={products}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ padding: 16, gap: 10 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="cube-outline" size={48} color={Colors.textMuted} />
              <Text style={styles.emptyText}>Aucun produit</Text>
            </View>
          }
          renderItem={({ item: p }) => (
            <View style={styles.row}>
              <View style={styles.img}>
                {p.images[0]
                  ? <Image source={{ uri: p.images[0] }} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
                  : <Text style={{ fontSize: 22 }}>📦</Text>}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name} numberOfLines={1}>{p.name}</Text>
                <Text style={styles.price}>{formatPrice(p.price)}</Text>
                <View style={styles.metaRow}>
                  <View style={[styles.badge, { backgroundColor: p.isActive ? Colors.successBg : Colors.dangerBg }]}>
                    <Text style={[styles.badgeText, { color: p.isActive ? Colors.success : Colors.danger }]}>
                      {p.isActive ? "Actif" : "Inactif"}
                    </Text>
                  </View>
                  <Text style={styles.stock}>Stock : {p.stock}</Text>
                </View>
              </View>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  empty:     { alignItems: "center", marginTop: 60, gap: 10 },
  emptyText: { fontSize: 15, color: Colors.textMuted },
  row: {
    flexDirection: "row", gap: 12, alignItems: "center",
    backgroundColor: Colors.bgCard, borderRadius: 14, padding: 12,
    borderWidth: 1, borderColor: "rgba(184,134,11,0.1)",
  },
  img:      { width: 64, height: 64, borderRadius: 10, overflow: "hidden", backgroundColor: "#F7F4F0", alignItems: "center", justifyContent: "center" },
  name:     { fontSize: 14, fontWeight: "700", color: Colors.text, marginBottom: 2 },
  price:    { fontSize: 15, fontWeight: "900", color: Colors.primary, marginBottom: 6 },
  metaRow:  { flexDirection: "row", alignItems: "center", gap: 10 },
  badge:    { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 100 },
  badgeText:{ fontSize: 10, fontWeight: "700" },
  stock:    { fontSize: 11, color: Colors.textMuted },
});
