import AsyncStorage from "@react-native-async-storage/async-storage";
import realApi, { IS_ONLINE_CONFIGURED } from "../api/axios";

// Online-first auth: backend JWT when EXPO_PUBLIC_API_URL is set and the
// backend answers; local/offline demo auth as fallback. Local passwords are
// hashed with a simple
// local hash only to avoid storing them in plain text on the device;
// this is a demo, not production security.
const USERS_KEY = "snack_dyali_users_v1";
const SESSION_KEY = "snack_dyali_session_v1";
const TOKEN_KEY = "snack_dyali_token";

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

async function loginLocal(email: string, password: string): Promise<User> {
  const users = await loadUsers();
  const user = users.find((u) => u.email === email.trim().toLowerCase());
  if (!user || user.passwordHash !== hash(password)) {
    throw new Error("Email ou mot de passe incorrect.");
  }
  const session: User = { name: user.name, email: user.email };
  await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

async function registerLocal(name: string, email: string, password: string): Promise<User> {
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

function backendMessage(error: any): string | null {
  // HTTP response from backend = real answer (wrong password, duplicate...).
  // No response = backend unreachable -> caller falls back to local auth.
  return error?.response?.data?.message ?? null;
}

export async function login(email: string, password: string): Promise<User> {
  if (IS_ONLINE_CONFIGURED) {
    try {
      const { data } = await realApi.post("/auth/login", {
        email: email.trim().toLowerCase(),
        password,
      });
      await AsyncStorage.setItem(TOKEN_KEY, data.token);
      const session: User = { name: data.user.name, email: data.user.email };
      await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
      return session;
    } catch (error) {
      const message = backendMessage(error);
      if (message) throw new Error(message);
      // Backend unreachable: offline fallback below.
    }
  }
  return loginLocal(email, password);
}

export async function register(name: string, email: string, password: string): Promise<User> {
  if (IS_ONLINE_CONFIGURED) {
    try {
      const { data } = await realApi.post("/auth/register", {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      });
      return { name: data.user.name, email: data.user.email };
    } catch (error) {
      const message = backendMessage(error);
      if (message) throw new Error(message);
    }
  }
  return registerLocal(name, email, password);
}

export async function getSession(): Promise<User | null> {
  const raw = await AsyncStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

export async function logout(): Promise<void> {
  await AsyncStorage.removeItem(SESSION_KEY);
  await AsyncStorage.removeItem(TOKEN_KEY);
}
