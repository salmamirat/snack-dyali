import AsyncStorage from "@react-native-async-storage/async-storage";

// Local/offline demo auth (no backend). Passwords are hashed with a simple
// local hash only to avoid storing them in plain text on the device;
// this is a demo, not production security.
const USERS_KEY = "snack_dyali_users_v1";
const SESSION_KEY = "snack_dyali_session_v1";

export interface User { name: string; email: string; }
interface StoredUser extends User { passwordHash: string; }

export const DEMO_EMAIL = "demo@snackdyali.local";
export const DEMO_PASSWORD = "demo1234";

function hash(value: string): string {
  let h = 5381;
  for (let i = 0; i < value.length; i++) h = ((h << 5) + h + value.charCodeAt(i)) >>> 0;
  return "h" + h.toString(16);
}

async function loadUsers(): Promise<StoredUser[]> {
  const raw = await AsyncStorage.getItem(USERS_KEY);
  let users: StoredUser[] = [];
  if (raw) { try { users = JSON.parse(raw); } catch { users = []; } }
  if (!users.some((u) => u.email === DEMO_EMAIL)) {
    users.push({ name: "Demo", email: DEMO_EMAIL, passwordHash: hash(DEMO_PASSWORD) });
    await AsyncStorage.setItem(USERS_KEY, JSON.stringify(users));
  }
  return users;
}

export async function login(email: string, password: string): Promise<User> {
  const users = await loadUsers();
  const user = users.find((u) => u.email === email.trim().toLowerCase());
  if (!user || user.passwordHash !== hash(password)) {
    throw new Error("Email ou mot de passe incorrect.");
  }
  const session: User = { name: user.name, email: user.email };
  await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export async function register(name: string, email: string, password: string): Promise<User> {
  const cleanEmail = email.trim().toLowerCase();
  if (!name.trim()) throw new Error("Le nom est obligatoire.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new Error("Email invalide.");
  if (password.length < 6) throw new Error("Mot de passe : 6 caractères minimum.");
  const users = await loadUsers();
  if (users.some((u) => u.email === cleanEmail)) throw new Error("Un compte existe déjà avec cet email sur cet appareil.");
  users.push({ name: name.trim(), email: cleanEmail, passwordHash: hash(password) });
  await AsyncStorage.setItem(USERS_KEY, JSON.stringify(users));
  // No auto-login: user confirms by logging in with same info.
  return { name: name.trim(), email: cleanEmail };
}

export async function getSession(): Promise<User | null> {
  const raw = await AsyncStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

export async function logout(): Promise<void> {
  await AsyncStorage.removeItem(SESSION_KEY);
}
