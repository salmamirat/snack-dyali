import { View, Text, TouchableOpacity, Switch, StyleSheet, Image } from "react-native";
import { Edit2, Trash2 } from "lucide-react-native";
import { Plat } from "../types/plat";

interface PlatCardProps {
  plat: Plat;
  onEdit: () => void;
  onDelete: () => void;
  onToggleDispo: (value: boolean) => void;
}

// Photos locales (assets/images/plats) : aucun internet necessaire.
// Chaque variante connue a sa propre photo (poulet / viande / mixte / thon...).
const PLAT_IMAGES = {
  tacos: require("../../assets/images/plats/tacos.jpg"),
  tacosViande: require("../../assets/images/plats/tacos-viande.jpg"),
  tacosMixte: require("../../assets/images/plats/tacos-mixte.jpg"),
  sandwich: require("../../assets/images/plats/sandwich.jpg"),
  sandwichThon: require("../../assets/images/plats/sandwich-thon.jpg"),
  sandwichViande: require("../../assets/images/plats/sandwich-viande.jpg"),
  panini: require("../../assets/images/plats/panini.jpg"),
  pizza: require("../../assets/images/plats/pizza.jpg"),
  jus: require("../../assets/images/plats/jus.jpg"),
  soda: require("../../assets/images/plats/soda.jpg"),
  eau: require("../../assets/images/plats/eau.jpg"),
  burger: require("../../assets/images/plats/burger.jpg"),
};

function platImage(plat: Plat) {
  const n = plat.nom.toLowerCase();
  if (n.includes("pizza")) return PLAT_IMAGES.pizza;
  if (n.includes("panini")) return PLAT_IMAGES.panini;
  // Variantes d'abord, sinon tous les tacos/sandwichs auraient la meme photo.
  if (n.includes("tacos") && n.includes("mixte")) return PLAT_IMAGES.tacosMixte;
  if (n.includes("tacos") && (n.includes("viande") || n.includes("hach"))) return PLAT_IMAGES.tacosViande;
  if (n.includes("tacos")) return PLAT_IMAGES.tacos;
  if (n.includes("thon")) return PLAT_IMAGES.sandwichThon;
  if (n.includes("sandwich") && (n.includes("viande") || n.includes("boeuf") || n.includes("bœuf"))) return PLAT_IMAGES.sandwichViande;
  if (n.includes("sandwich")) return PLAT_IMAGES.sandwich;
  if (n.includes("jus")) return PLAT_IMAGES.jus;
  if (n.includes("soda") || n.includes("coca") || n.includes("cola")) return PLAT_IMAGES.soda;
  if (n.includes("eau")) return PLAT_IMAGES.eau;
  if (n.includes("burger")) return PLAT_IMAGES.burger;
  const c = plat.categorie.toLowerCase();
  if (c === "boissons") return PLAT_IMAGES.soda;
  if (c === "tacos") return PLAT_IMAGES.tacos;
  if (c === "sandwichs") return PLAT_IMAGES.sandwich;
  return PLAT_IMAGES.burger;
}

export default function PlatCard({ plat, onEdit, onDelete, onToggleDispo }: PlatCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.imagePlaceholder}>
        <Image source={platImage(plat)} style={styles.platImage} resizeMode="cover" />
        <View style={styles.dispoBadgeWrapper}>
          <Text style={[styles.dispoBadge, !plat.disponible && styles.ruptureBadge]}>
            {plat.disponible ? "Disponible" : "Indisponible"}
          </Text>
        </View>
      </View>

      <View style={styles.cardInfo}>
        <Text style={styles.platCat}>{plat.categorie.toUpperCase()}</Text>
        <View style={styles.rowBetween}>
          <Text style={styles.platNom}>{plat.nom}</Text>
          <Text style={styles.platPrix}>{plat.prix} DH</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.cardActions}>
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Disponibilité</Text>
            <Switch
              value={plat.disponible}
              onValueChange={onToggleDispo}
              trackColor={{ false: "#e2e2e2", true: "#ff8c42" }}
              thumbColor="#ffffff"
              style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
            />
          </View>
          <View style={styles.actionButtons}>
            <TouchableOpacity onPress={onEdit} style={styles.iconBtn}>
              <Edit2 size={16} color="#564338" />
            </TouchableOpacity>
            <TouchableOpacity onPress={onDelete} style={styles.iconBtn}>
              <Trash2 size={16} color="#ba1a1a" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: "#ffffff", borderRadius: 16, overflow: "hidden", marginBottom: 12, elevation: 1, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8 },
  imagePlaceholder: { height: 140 },
  platImage: { width: "100%", height: "100%" },
  dispoBadgeWrapper: { position: "absolute", top: 12, right: 12, backgroundColor: "#ffffff", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  dispoBadge: { color: "#006e1c", fontSize: 11, fontWeight: "700" },
  ruptureBadge: { color: "#ba1a1a" },
  cardInfo: { padding: 12 },
  platCat: { color: "#564338", fontSize: 11, fontWeight: "700", marginBottom: 4 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  platNom: { fontSize: 16, fontWeight: "600", color: "#1a1c1c" },
  platPrix: { fontSize: 16, fontWeight: "600", color: "#1a1c1c" },
  divider: { height: 1, backgroundColor: "#f3f3f3", marginVertical: 12 },
  cardActions: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  switchRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  switchLabel: { fontSize: 12, color: "#564338" },
  actionButtons: { flexDirection: "row", gap: 16 },
  iconBtn: { padding: 4 },
});
