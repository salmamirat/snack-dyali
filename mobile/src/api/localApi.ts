import AsyncStorage from "@react-native-async-storage/async-storage";
import { Plat } from "../types/plat";

// Local/offline data layer (no backend hosting needed).
// Mimics the small axios surface the app used: get/post/put/delete -> { data }
const KEY = "snack_dyali_plats_v1";

const SEED: Plat[] = [
  { id: 1, nom: "Tacos Poulet", prix: 35, categorie: "Tacos", disponible: true },
  { id: 2, nom: "Tacos Viande Hachée", prix: 40, categorie: "Tacos", disponible: true },
  { id: 3, nom: "Sandwich Poulet", prix: 25, categorie: "Sandwichs", disponible: true },
  { id: 4, nom: "Sandwich Thon", prix: 20, categorie: "Sandwichs", disponible: true },
  { id: 5, nom: "Panini 3 Fromages", prix: 28, categorie: "Sandwichs", disponible: false },
  { id: 6, nom: "Jus d'Orange", prix: 15, categorie: "Boissons", disponible: true },
  { id: 7, nom: "Soda 33cl", prix: 8, categorie: "Boissons", disponible: true },
  { id: 8, nom: "Eau Minérale 50cl", prix: 5, categorie: "Boissons", disponible: true },
];

async function load(): Promise<Plat[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) {
    await AsyncStorage.setItem(KEY, JSON.stringify(SEED));
    return [...SEED];
  }
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...SEED];
  } catch {
    return [...SEED];
  }
}

async function save(plats: Plat[]) {
  await AsyncStorage.setItem(KEY, JSON.stringify(plats));
  await AsyncStorage.setItem("plats_cache", JSON.stringify(plats));
  await AsyncStorage.setItem("last_sync", new Date().toISOString());
}

function idFrom(url: string): number {
  const m = url.match(/\/plats\/(\d+)/);
  return m ? Number(m[1]) : NaN;
}

const api = {
  async get(url: string): Promise<{ data: any }> {
    const plats = await load();
    if (url === "/plats") return { data: plats };
    const plat = plats.find((p) => p.id === idFrom(url));
    if (!plat) throw new Error("Plat introuvable");
    return { data: plat };
  },
  async post(_url: string, body: Omit<Plat, "id">) {
    const plats = await load();
    const plat: Plat = {
      ...body,
      prix: Number(body.prix),
      id: Date.now(),
      created_at: new Date().toISOString(),
    };
    plats.unshift(plat);
    await save(plats);
    return { data: plat };
  },
  async put(url: string, body: Partial<Plat>) {
    const plats = await load();
    const id = idFrom(url);
    const idx = plats.findIndex((p) => p.id === id);
    if (idx < 0) throw new Error("Plat introuvable");
    plats[idx] = { ...plats[idx], ...body, id, prix: Number(body.prix ?? plats[idx].prix) };
    await save(plats);
    return { data: plats[idx] };
  },
  async delete(url: string) {
    const plats = await load();
    const id = idFrom(url);
    await save(plats.filter((p) => p.id !== id));
    return { data: { ok: true } };
  },
};

export default api;
