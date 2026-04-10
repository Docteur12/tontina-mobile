import { useEffect, useState, useCallback } from "react";
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, TextInput, ActivityIndicator, Image,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/constants/colors";
import { apiFetch } from "@/lib/api";
import { formatPrice, calculateMonthly } from "@/lib/utils";

interface Product {
  id: string; slug: string; name: string; price: number;
  images: string[]; cotisationEnabled: boolean;
  maxMonths: number; interestRate: number; stock: number;
  category: { id: string; name: string };
}

interface Category {
  id: string; name: string;
}

const PAGE_SIZE = 12;

export default function ProductsScreen() {
  const router = useRouter();

  const [products,   setProducts]   = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore,    setHasMore]    = useState(true);
  const [page,       setPage]       = useState(0);
  const [search,     setSearch]     = useState("");
  const [catId,      setCatId]      = useState<string | null>(null);

  // Chargement des catégories
  useEffect(() => {
    apiFetch<Category[]>("/api/categories").then(setCategories).catch(console.error);
  }, []);

  // Chargement initial / rechargement quand filtre change
  const load = useCallback(async (reset = false) => {
    const skip = reset ? 0 : page * PAGE_SIZE;
    if (!reset && !hasMore) return;

    reset ? setLoading(true) : setLoadingMore(true);
    try {
      const params = new URLSearchParams({
        take: String(PAGE_SIZE),
        skip: String(skip),
        ...(catId  ? { category: catId }    : {}),
        ...(search ? { search }             : {}),
      });
      const data = await apiFetch<Product[]>(`/api/products?${params}`);
      setProducts((prev) => reset ? data : [...prev, ...data]);
      setHasMore(data.length === PAGE_SIZE);
      if (!reset) setPage((p) => p + 1);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [page, catId, search, hasMore]);

  // Reset quand filtre change
  useEffect(() => {
    setPage(0);
    setHasMore(true);
    load(true);
  }, [catId, search]);

  const renderProduct = ({ item: p }: { item: Product }) => {
    const monthly = p.cotisationEnabled
      ? calculateMonthly(p.price, p.maxMonths, p.interestRate)
      : null;
    const outOfStock = p.stock === 0;

    return (
      <TouchableOpacity
        style={[styles.card, outOfStock && { opacity: 0.6 }]}
        onPress={() => router.push(`/product/${p.slug}`)}
        activeOpacity={0.85}
      >
        <View style={styles.cardImg}>
          {p.images[0]
            ? <Image source={{ uri: p.images[0] }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
            : <Text style={{ fontSize: 36 }}>📦</Text>}
          {p.cotisationEnabled && !outOfStock && (
            <View style={styles.badgeCotis}>
              <Text style={styles.badgeCotisText}>Cotisation ✓</Text>
            </View>
          )}
          {outOfStock && (
            <View style={[styles.badgeCotis, { backgroundColor: "rgba(30,30,30,0.75)" }]}>
              <Text style={styles.badgeCotisText}>Rupture</Text>
            </View>
          )}
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.cardCat}>{p.category.name}</Text>
          <Text style={styles.cardName} numberOfLines={2}>{p.name}</Text>
          {monthly ? (
            <>
              <Text style={styles.cardPrice}>
                {formatPrice(monthly)}<Text style={styles.cardPriceSub}>/mois</Text>
              </Text>
              <Text style={styles.cardTotal}>Total : {formatPrice(p.price)}</Text>
            </>
          ) : (
            <Text style={styles.cardPrice}>{formatPrice(p.price)}</Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.bg }}>

      {/* Header + recherche */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Catalogue</Text>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={16} color={Colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher un produit..."
            placeholderTextColor={Colors.textMuted}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={16} color={Colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Chips catégories */}
      {categories.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          <TouchableOpacity
            style={[styles.chip, catId === null && styles.chipActive]}
            onPress={() => setCatId(null)}
          >
            <Text style={[styles.chipText, catId === null && styles.chipTextActive]}>Tout</Text>
          </TouchableOpacity>
          {categories.map((c) => (
            <TouchableOpacity
              key={c.id}
              style={[styles.chip, catId === c.id && styles.chipActive]}
              onPress={() => setCatId(c.id)}
            >
              <Text style={[styles.chipText, catId === c.id && styles.chipTextActive]}>{c.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {loading ? (
        <ActivityIndicator color={Colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={products}
          keyExtractor={(p) => p.id}
          renderItem={renderProduct}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          onEndReached={() => load(false)}
          onEndReachedThreshold={0.4}
          ListFooterComponent={loadingMore
            ? <ActivityIndicator color={Colors.primary} style={{ marginVertical: 16 }} />
            : null}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={{ fontSize: 40 }}>📦</Text>
              <Text style={styles.emptyText}>Aucun produit trouvé</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 10 },
  headerTitle: { fontSize: 24, fontWeight: "900", color: Colors.text, marginBottom: 12 },
  searchBox: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: Colors.bgCard,
    borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10,
    borderWidth: 1, borderColor: "rgba(184,134,11,0.2)",
  },
  searchInput: { flex: 1, fontSize: 14, color: Colors.text },

  chips: { paddingHorizontal: 16, paddingBottom: 10, gap: 8 },
  chip: {
    paddingHorizontal: 16, paddingVertical: 7,
    borderRadius: 100, borderWidth: 1,
    borderColor: "rgba(184,134,11,0.25)",
    backgroundColor: Colors.bgCard,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText:   { fontSize: 12, fontWeight: "600", color: Colors.textMuted },
  chipTextActive: { color: "#fff" },

  list: { padding: 12, paddingBottom: 80 },
  row:  { justifyContent: "space-between", marginBottom: 12 },
  card: {
    width: "48.5%",
    backgroundColor: Colors.bgCard,
    borderRadius: 16, overflow: "hidden",
    borderWidth: 1, borderColor: "rgba(224,123,32,0.1)",
  },
  cardImg: {
    aspectRatio: 1, backgroundColor: "#F7F4F0",
    alignItems: "center", justifyContent: "center", position: "relative",
  },
  badgeCotis: {
    position: "absolute", top: 8, left: 8,
    backgroundColor: "rgba(184,134,11,0.9)",
    borderRadius: 100, paddingHorizontal: 8, paddingVertical: 3,
  },
  badgeCotisText: { color: "#fff", fontSize: 9, fontWeight: "700" },
  cardBody:     { padding: 10 },
  cardCat:      { fontSize: 9, fontWeight: "700", color: Colors.textMuted, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 2 },
  cardName:     { fontSize: 12, fontWeight: "700", color: Colors.text, lineHeight: 16, marginBottom: 6 },
  cardPrice:    { fontSize: 18, fontWeight: "900", color: Colors.primary },
  cardPriceSub: { fontSize: 11, fontWeight: "400", color: Colors.textMuted },
  cardTotal:    { fontSize: 10, color: Colors.gold, marginTop: 1 },
  empty:        { alignItems: "center", marginTop: 60, gap: 12 },
  emptyText:    { fontSize: 15, color: Colors.textMuted, fontWeight: "600" },
});
