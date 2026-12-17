import AsyncStorage from "@react-native-async-storage/async-storage";
import { Plat } from "../types/plat";

// Local/offline data layer (no backend hosting needed).
// Mimics the small axios surface the app used: get/post/put/delete -> { data }
const KEY = "snack_dyali_plats_v1";
const SEED_VERSION_KEY = "snack_dyali_seed_version";
const SEED_VERSION = 2;

// Menu complet : chaque type est represente, chaque plat a sa propre photo locale.
const SEED: Plat[] = [
  { id: 1, nom: "Tacos Poulet", prix: 35, categorie: "Tacos", disponible: true },
  { id: 2, nom: "Tacos Viande Hachée", prix: 40, categorie: "Tacos", disponible: true },
  { id: 3, nom: "Tacos Mixte", prix: 45, categorie: "Tacos", disponible: true },
  { id: 4, nom: "Sandwich Poulet", prix: 25, categorie: "Sandwichs", disponible: true },
  { id: 5, nom: "Sandwich Thon", prix: 20, categorie: "Sandwichs", disponible: true },
  { id: 6, nom: "Sandwich Viande", prix: 28, categorie: "Sandwichs", disponible: true },
  { id: 7, nom: "Burger Bœuf", prix: 32, categorie: "Burgers", disponible: true },
  { id: 8, nom: "Pizza Margherita", prix: 45, categorie: "Pizzas", disponible: true },
  { id: 9, nom: "Panini 3 Fromages", prix: 28, categorie: "Paninis", disponible: true },
  { id: 10, nom: "Jus d'Orange", prix: 15, categorie: "Boissons", disponible: true },
  { id: 11, nom: "Soda 33cl", prix: 8, categorie: "Boissons", disponible: true },
  { id: 12, nom: "Eau Minérale 50cl", prix: 5, categorie: "Boissons", disponible: true },
];

async function load(): Promise<Plat[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) {
    await AsyncStorage.setItem(KEY, JSON.stringify(SEED));
    await AsyncStorage.setItem(SEED_VERSION_KEY, String(SEED_VERSION));
    return [...SEED];
  }
  let plats: Plat[];
  try {
    const parsed = JSON.parse(raw);
    plats = Array.isArray(parsed) ? parsed : [...SEED];
  } catch {
    return [...SEED];
  }
  // Mise a jour du menu sur une installation existante : on ajoute seulement
  // les plats du seed qui manquent (par nom), sans toucher au compte ni aux
  // plats ajoutes/modifies par l'utilisateur.
  const version = Number(await AsyncStorage.getItem(SEED_VERSION_KEY)) || 1;
  if (version < SEED_VERSION) {
    const noms = new Set(plats.map((p) => p.nom.trim().toLowerCase()));
    const manquants = SEED.filter((p) => !noms.has(p.nom.trim().toLowerCase()));
    // Le panini passe de "Sandwichs" a sa propre categorie "Paninis".
    plats = plats.map((p) =>
      p.nom.trim().toLowerCase() === "panini 3 fromages"
        ? { ...p, categorie: "Paninis", disponible: true }
        : p
    );
    // Nouveaux ids pour eviter toute collision avec les plats existants.
    let nextId = Math.max(0, ...plats.map((p) => p.id)) + 1;
    plats = [...plats, ...manquants.map((p) => ({ ...p, id: nextId++ }))];
    await AsyncStorage.setItem(KEY, JSON.stringify(plats));
    await AsyncStorage.setItem(SEED_VERSION_KEY, String(SEED_VERSION));
  }
  return plats;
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
