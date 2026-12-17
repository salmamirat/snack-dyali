import { useState, useEffect } from "react";
import { View, Text, FlatList, TouchableOpacity, StyleSheet, TextInput, Alert, ScrollView } from "react-native";
import { useQueryClient, useQuery, useMutation } from "@tanstack/react-query";
import { useRouter, useFocusEffect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCallback } from "react";
import { getSession, logout, User } from "../services/auth";
import { Plus, RefreshCcw, Search, Home as HomeIcon, ShoppingBag, User as UserIcon, Trash2, LogOut, Sandwich, CircleUserRound } from "lucide-react-native";
import { useNetInfo } from "@react-native-community/netinfo";
import AsyncStorage from "@react-native-async-storage/async-storage";
import api from "../api";
import { formatLastSync } from "../utils/date";
import { Plat } from "../types/plat";
import Loading from "../components/Loading";
import SyncBanner from "../components/SyncBanner";
import PlatCard from "../components/PlatCard";

interface Order { id: number; platNom: string; prix: number; statut: "En préparation" | "Prête" | "Livrée"; }
const ORDERS_KEY = "snack_dyali_orders_v1";
const SEED_ORDERS: Order[] = [
  { id: 1, platNom: "Tacos Poulet", prix: 35, statut: "En préparation" },
  { id: 2, platNom: "Jus d'Orange", prix: 15, statut: "Prête" },
];
async function loadOrders(): Promise<Order[]> {
  const raw = await AsyncStorage.getItem(ORDERS_KEY);
  if (!raw) { await AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(SEED_ORDERS)); return [...SEED_ORDERS]; }
  try { const parsed = JSON.parse(raw); return Array.isArray(parsed) ? parsed : [...SEED_ORDERS]; }
  catch { return [...SEED_ORDERS]; }
}

export default function Home() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const netInfo = useNetInfo();
  const [isApiOffline, setIsApiOffline] = useState(false);
  const [lastSyncDate, setLastSyncDate] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("Tout");
  const [tab, setTab] = useState<"menu" | "orders" | "profil">("menu");
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);

  useFocusEffect(useCallback(() => {
    let alive = true;
    getSession().then((session) => {
      if (!alive) return;
      if (!session) { router.replace("/login" as any); }
      else { setUser(session); }
      setAuthChecked(true);
    });
    return () => { alive = false; };
  }, []));

  useEffect(() => { loadOrders().then(setOrders); }, []);

  const saveOrders = async (next: Order[]) => {
    setOrders(next);
    await AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(next));
  };
  const addOrder = (plat: Plat) => {
    const order: Order = { id: Date.now(), platNom: plat.nom, prix: plat.prix, statut: "En préparation" };
    saveOrders([order, ...orders]);
    Alert.alert("Commande ajoutée", `${plat.nom} — ${plat.prix} DH`);
  };
  const advanceOrder = (order: Order) => {
    const nextStatut = order.statut === "En préparation" ? "Prête" : "Livrée";
    saveOrders(orders.map((o) => o.id === order.id ? { ...o, statut: nextStatut as Order["statut"] } : o));
  };
  const deleteOrder = (id: number) => saveOrders(orders.filter((o) => o.id !== id));
  const handleLogout = async () => { await logout(); router.replace("/login" as any); };

  const categories = ["Tout", "Tacos", "Sandwichs", "Burgers", "Pizzas", "Paninis", "Boissons"];

  useEffect(() => {
    const loadInitialSyncTime = async () => {
      try {
        const storedSync = await AsyncStorage.getItem("last_sync");
        if (storedSync) {
          setLastSyncDate(storedSync);
        }
      } catch (error) {
        console.error("Error loading initial last_sync:", error);
      }
    };
    loadInitialSyncTime();
  }, []);

  const { data: plats, isLoading, refetch, isFetching } = useQuery<Plat[]>({
    queryKey: ["plats"],
    queryFn: async () => {
      try {
        const { data } = await api.get("/plats");
        await AsyncStorage.setItem("plats_cache", JSON.stringify(data));
        const now = new Date().toISOString();
        await AsyncStorage.setItem("last_sync", now);
        setLastSyncDate(now);
        setIsApiOffline(false);
        return data;
      } catch (error) {
        setIsApiOffline(true);
        const cached = await AsyncStorage.getItem("plats_cache");
        const lastSync = await AsyncStorage.getItem("last_sync");
        if (lastSync) setLastSyncDate(lastSync);
        if (cached) return JSON.parse(cached);
        throw error;
      }
    }
  });

  const isOffline = netInfo.isConnected === false || isApiOffline;

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/plats/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["plats"] });
    },
    onError: () => {
      Alert.alert("Erreur", "Impossible de supprimer en mode hors-ligne.");
    }
  });

  const toggleDispoMutation = useMutation({
    mutationFn: async ({ id, disponible }: { id: number, disponible: boolean }) => {
      await api.put(`/plats/${id}`, { disponible });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["plats"] });
    },
    onError: () => {
      Alert.alert("Erreur", "Modification impossible hors-ligne.");
    }
  });

  const handleDelete = (id: number) => {
    Alert.alert(
      "Supprimer ce plat ?",
      "Cette action est irréversible.",
      [
        { text: "Annuler", style: "cancel" },
        { text: "Supprimer", style: "destructive", onPress: () => deleteMutation.mutate(id) },
      ]
    );
  };

  const filteredPlats = plats?.filter((p: Plat) => {
    const matchesSearch = p.nom.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = activeCategory === "Tout" || p.categorie.toLowerCase() === activeCategory.toLowerCase();
    return matchesSearch && matchesCategory;
  }) || [];

  if (!authChecked || (isLoading && !plats)) return <Loading />;

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <SyncBanner isOffline={isOffline} lastSyncText={formatLastSync(lastSyncDate)} onForceSync={refetch} />

      <View style={styles.header}>
        <View style={styles.headerBrand}><View style={styles.logoBadge}><Sandwich size={20} color="#ffffff" /></View><Text style={styles.headerTitle}>Snack Dyali</Text></View>
        <TouchableOpacity onPress={() => refetch()}>
          <RefreshCcw size={20} color="#ff8c42" />
        </TouchableOpacity>
      </View>

      {tab === "menu" && (
      <View style={styles.content}>
        <Text style={styles.pageTitle}>Liste des plats</Text>

        <View style={styles.searchContainer}>
          <Search size={20} color="#5f5e5e" />
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher un plat..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor="#5f5e5e"
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoriesScroll} contentContainerStyle={styles.categories}>
          {categories.map(cat => (
            <TouchableOpacity
              key={cat}
              style={[styles.categoryPill, activeCategory === cat && styles.categoryPillActive]}
              onPress={() => setActiveCategory(cat)}
            >
              <Text style={[styles.categoryText, activeCategory === cat && styles.categoryTextActive]}>{cat}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <FlatList
          data={filteredPlats}
          keyExtractor={(item) => item.id.toString()}
          showsVerticalScrollIndicator={false}
          onRefresh={refetch}
          refreshing={isFetching}
          renderItem={({ item }) => (
            <PlatCard
              plat={item}
              onEdit={() => router.push(`/edit/${item.id}` as any)}
              onDelete={() => handleDelete(item.id)}
              onToggleDispo={(val) => toggleDispoMutation.mutate({ id: item.id, disponible: val })}
            />
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>Aucun plat trouvé</Text>
            </View>
          }
          contentContainerStyle={styles.listContent}
        />
      </View>
      )}

      {tab === "orders" && (
        <View style={styles.content}>
          <Text style={styles.pageTitle}>Orders</Text>
          <Text style={styles.sectionLabel}>Commander un plat disponible :</Text>
          <View style={styles.orderPlatRow}>
            {(plats || []).filter((pl) => pl.disponible).map((pl) => (
              <TouchableOpacity key={pl.id} style={styles.orderPlatBtn} onPress={() => addOrder(pl)}>
                <Text style={styles.orderPlatText}>+ {pl.nom} · {pl.prix} DH</Text>
              </TouchableOpacity>
            ))}
          </View>
          <FlatList
            data={orders}
            keyExtractor={(item) => item.id.toString()}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={<View style={styles.empty}><Text style={styles.emptyText}>Aucune commande</Text></View>}
            renderItem={({ item }) => (
              <View style={styles.orderCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.orderNom}>{item.platNom}</Text>
                  <Text style={styles.orderMeta}>{item.prix} DH · {item.statut}</Text>
                </View>
                {item.statut !== "Livrée" && (
                  <TouchableOpacity style={styles.orderBtn} onPress={() => advanceOrder(item)}>
                    <Text style={styles.orderBtnText}>{item.statut === "En préparation" ? "Prête" : "Livrée"}</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={() => deleteOrder(item.id)} style={{ padding: 6 }}>
                  <Trash2 size={18} color="#ba1a1a" />
                </TouchableOpacity>
              </View>
            )}
          />
        </View>
      )}

      {tab === "profil" && (
        <View style={styles.content}>
          <Text style={styles.pageTitle}>Profil</Text>
          <View style={styles.profilCard}>
            <View style={styles.profilAvatar}><CircleUserRound size={72} color="#9b4500" strokeWidth={1.4} /></View>
            <Text style={styles.profilName}>{user?.name || "—"}</Text>
            <Text style={styles.profilEmail}>{user?.email || "—"}</Text>
          </View>
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <LogOut size={18} color="#ffffff" />
            <Text style={styles.logoutText}>Se déconnecter</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem} onPress={() => setTab("menu")}>
          <HomeIcon size={24} color={tab === "menu" ? "#ff8c42" : "#5f5e5e"} />
          <Text style={[styles.navText, tab === "menu" && { color: "#ff8c42" }]}>Menu</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => setTab("orders")}>
          <ShoppingBag size={24} color={tab === "orders" ? "#ff8c42" : "#5f5e5e"} />
          <Text style={[styles.navText, tab === "orders" && { color: "#ff8c42" }]}>Orders</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => setTab("profil")}>
          <UserIcon size={24} color={tab === "profil" ? "#ff8c42" : "#5f5e5e"} />
          <Text style={[styles.navText, tab === "profil" && { color: "#ff8c42" }]}>Profil</Text>
        </TouchableOpacity>
      </View>

      {tab === "menu" && (
        <TouchableOpacity style={styles.fab} onPress={() => router.push("/add" as any)}>
          <Plus size={24} color="#ffffff" />
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f9f9f9" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 16, backgroundColor: "#ffffff" },
  headerTitle: { fontSize: 24, fontWeight: "600", color: "#9b4500" },
  headerBrand: { flexDirection: "row", alignItems: "center", gap: 10 },
  logoBadge: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#ff8c42", alignItems: "center", justifyContent: "center" },
  content: { flex: 1, padding: 16 },
  pageTitle: { fontSize: 20, fontWeight: "600", color: "#1a1c1c", marginBottom: 16 },
  searchContainer: { flexDirection: "row", alignItems: "center", backgroundColor: "#ffffff", borderRadius: 8, paddingHorizontal: 12, height: 48, marginBottom: 16, borderWidth: 1, borderColor: "#e2e2e2" },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 14, color: "#1a1c1c" },
  categoriesScroll: { height: 56, marginBottom: 16, flexGrow: 0 },
  categories: { alignItems: "center", flexDirection: "row", gap: 8, paddingRight: 16, paddingVertical: 8 },
  categoryPill: { height: 40, justifyContent: "center", paddingHorizontal: 16, paddingVertical: 8, borderRadius: 9999, backgroundColor: "#ffffff", borderWidth: 1, borderColor: "#e2e2e2" },
  categoryPillActive: { backgroundColor: "#9b4500", borderColor: "#9b4500" },
  categoryText: { color: "#564338", fontSize: 14, fontWeight: "400", lineHeight: 18, includeFontPadding: false },
  categoryTextActive: { color: "#ffffff" },
  listContent: { paddingBottom: 120 },
  empty: { alignItems: "center", paddingTop: 48 },
  emptyText: { color: "#5f5e5e", fontSize: 14 },
  bottomNav: { flexDirection: "row", backgroundColor: "#ffffff", paddingVertical: 10, alignItems: "center", borderTopWidth: 1, borderTopColor: "#f3f3f3" },
  navItem: { flex: 1, alignItems: "center", gap: 4, paddingVertical: 4 },
  navText: { fontSize: 11, color: "#5f5e5e", fontWeight: "700" },
  fab: { position: "absolute", bottom: 96, right: 16, backgroundColor: "#ff8c42", width: 48, height: 48, borderRadius: 24, justifyContent: "center", alignItems: "center", elevation: 2, shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.12, shadowRadius: 12 },
  sectionLabel: { fontSize: 14, fontWeight: "600", color: "#564338", marginBottom: 8 },
  orderPlatRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
  orderPlatBtn: { backgroundColor: "#ffffff", borderWidth: 1, borderColor: "#ff8c42", borderRadius: 9999, paddingHorizontal: 12, paddingVertical: 8 },
  orderPlatText: { color: "#9b4500", fontSize: 13, fontWeight: "600" },
  orderCard: { flexDirection: "row", alignItems: "center", backgroundColor: "#ffffff", borderRadius: 12, padding: 14, marginBottom: 10, gap: 8 },
  orderNom: { fontSize: 16, fontWeight: "600", color: "#1a1c1c" },
  orderMeta: { fontSize: 13, color: "#564338", marginTop: 2 },
  orderBtn: { backgroundColor: "#ff8c42", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  orderBtnText: { color: "#ffffff", fontSize: 13, fontWeight: "700" },
  profilCard: { backgroundColor: "#ffffff", borderRadius: 16, padding: 24, alignItems: "center", marginBottom: 20 },
  profilAvatar: { width: 92, height: 92, borderRadius: 46, backgroundColor: "#fff1e6", alignItems: "center", justifyContent: "center", marginBottom: 12 },
  profilName: { fontSize: 20, fontWeight: "700", color: "#1a1c1c" },
  profilEmail: { fontSize: 14, color: "#564338", marginTop: 4 },
  logoutBtn: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8, backgroundColor: "#ba1a1a", borderRadius: 8, padding: 14 },
  logoutText: { color: "#ffffff", fontSize: 16, fontWeight: "700" },
});
