# 🍔 Snack Dyali

Application fullstack de gestion du menu d'un snack à Béni Mellal.  
**Backend** Node.js/Express/PostgreSQL + **Mobile** React Native (Expo).

---

## 📁 Structure du projet

```
snack-dyali/
├── backend/          # API REST Node.js + Express + Sequelize
│   ├── config/       # Configuration base de données
│   ├── controllers/  # Logique métier (CRUD plats + auth JWT/bcrypt)
│   ├── docs/         # Spécification OpenAPI
│   ├── models/       # Modèles Sequelize (Plat, User)
│   ├── middlewares/  # Middleware JWT
│   ├── seed/         # Seed 12 plats + utilisateur démo
│   ├── Dockerfile    # Image API
│   ├── docker-compose.yml  # PostgreSQL + API
│   ├── routes/       # Routes Express
│   └── server.js     # Point d'entrée
├── mobile/           # Application Expo (React Native)
│   └── src/
│       ├── api/          # Instance Axios configurée
│       ├── app/          # Écrans (Expo Router)
│       ├── components/   # Composants réutilisables
│       ├── hooks/        # Custom hooks (usePlats, usePlatMutations)
│       ├── schemas/      # Validation Zod
│       ├── services/     # Tâche de fond (background sync)
│       ├── styles/       # Design tokens (couleurs)
│       ├── types/        # Interfaces TypeScript
│       └── utils/        # Utilitaires (formatage dates)
└── README.md
```

---

## 🛠️ Installation (clone-and-run)

### Prérequis

- Docker + Docker Compose (backend + PostgreSQL)
- Node.js v18+ et Expo Go / émulateur (mobile)

### 1. Backend + base de données (online)

```bash
cd backend
docker compose up --build
```

Cela démarre PostgreSQL **et** l'API sur `http://localhost:3000`.
Au premier démarrage, Sequelize crée les tables (`plats`, `users`) et le seed
insère les 12 plats du menu + l'utilisateur démo `demo@snackdyali.local` / `demo1234`.
Documentation interactive : **http://localhost:3000/docs** (Scalar).

> Sans Docker : créer une base PostgreSQL, copier `backend/.env.example` vers
> `backend/.env`, puis `npm install && npm run dev`.

### 2. Mobile

```bash
cd mobile
cp .env.example .env   # EXPO_PUBLIC_API_URL selon ton cas (voir le fichier)
npm install
npm start
```

- Émulateur Android : `EXPO_PUBLIC_API_URL=http://10.0.2.2:3000/api`
- Téléphone physique : l'IP LAN de ton PC, ex. `http://192.168.1.10:3000/api`
- iOS simulateur / web : `http://localhost:3000/api`

### Online / offline

- **Online** : si `EXPO_PUBLIC_API_URL` est défini et le backend répond,
  l'app utilise l'API réelle (login/register JWT + bcrypt, plats en PostgreSQL).
- **Offline** : sans `.env`, ou si le backend est injoignable, l'app bascule
  automatiquement sur le menu local AsyncStorage (12 plats) et l'auth locale —
  c'est le comportement de l'APK actuel. Dès que le backend répond à nouveau,
  les requêtes repartent en online.

---

## 📖 Documentation API

La documentation interactive est disponible sur **http://localhost:3000/docs** (Scalar UI).

### Endpoints

| Méthode | Route            | Description          | Code |
|---------|------------------|----------------------|------|
| POST    | /api/auth/register | Créer un compte (bcrypt) | 201 |
| POST    | /api/auth/login  | Login, retourne un JWT | 200 |
| GET     | /api/plats       | Liste des plats      | 200  |
| GET     | /api/plats/:id   | Détail d'un plat     | 200  |
| POST    | /api/plats       | Créer un plat (JWT)  | 201  |
| PUT     | /api/plats/:id   | Modifier un plat (JWT) | 200  |
| DELETE  | /api/plats/:id   | Supprimer un plat (JWT) | 204  |

### Gestion d'erreurs

- `401` : Token JWT manquant/invalide, ou login incorrect
- `409` : Email déjà utilisé à l'inscription
- `404` : Plat introuvable
- `400` : Données invalides (nom vide, prix négatif)
- `500` : Erreur serveur

---

## ⭐ Tâche de fond — Synchronisation

C'est la fonctionnalité principale du projet.

### Fonctionnement

1. **Enregistrement** : En mode online (`EXPO_PUBLIC_API_URL` défini), une tâche de fond est enregistrée au démarrage via `expo-task-manager` + `expo-background-task`. En mode offline, aucune tâche n'est enregistrée.
2. **Exécution** : L'OS décide quand exécuter la tâche (intervalle minimum ~15 min). La tâche appelle `GET /api/plats` avec Axios et sauvegarde le résultat + un timestamp dans `AsyncStorage`.
3. **Mode hors-ligne** : Si le réseau échoue au lancement de l'app, les données du cache `AsyncStorage` sont affichées avec un bandeau "Mode hors-ligne".
4. **Dernière synchro** : La date de dernière synchronisation est affichée sur l'écran Liste ("il y a X min").
5. **Forcer la synchro** : Un bouton permet de déclencher manuellement la synchronisation (pull-to-refresh ou bouton refresh).
6. **Notifications** : Si la synchro détecte un changement dans le menu, une notification locale est envoyée.
7. **NetInfo** : L'indicateur de connectivité en temps réel utilise `@react-native-community/netinfo`.

### Fichier clé

`mobile/src/services/backgroundTask.ts` contient toute la logique :
- `defineTask()` pour définir ce que fait la tâche
- `registerBackgroundSync()` pour l'enregistrer auprès de l'OS

---

## 🎯 Fonctionnalités

### Must Have
- ✅ F1 — Lister les plats (useQuery + cache AsyncStorage)
- ✅ F2 — Ajouter un plat (useMutation + invalidation)
- ✅ F3 — Modifier un plat (formulaire pré-rempli)
- ✅ F4 — Supprimer un plat (avec confirmation Alert)
- ✅ F5 — Toggle disponibilité (optimistic update)
- ✅ F6 — Sync en arrière-plan (expo-task-manager + AsyncStorage)
- ✅ F7 — Documentation API (/docs avec Scalar UI)

### Bonus
- ✅ Notification locale quand la synchro détecte un changement
- ✅ Optimistic update sur le toggle disponibilité
- ✅ Filtre par catégorie + barre de recherche
- ✅ Pull-to-refresh branché sur refetch()
- ✅ Indicateur de connectivité en temps réel (NetInfo)

---

## 🧪 Démo (5 minutes)

1. Lancer le backend (`cd backend && docker compose up --build`)
2. Lancer le mobile (`cd mobile && npm start`)
3. Parcours CRUD : créer un plat → modifier → toggle disponibilité → supprimer
4. Couper le backend (Ctrl+C) → ouvrir l'app → bandeau "Mode hors-ligne" visible, données du cache affichées
5. Relancer le backend → appuyer sur "Forcer la synchro" (pull down) → données mises à jour
