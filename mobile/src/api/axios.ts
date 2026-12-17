import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Online mode is configured with EXPO_PUBLIC_API_URL (see mobile/.env.example).
// No env var = offline-only build (current APK behaviour).
const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/$/, "");
export const API_URL = envUrl
  ? envUrl.endsWith("/api")
    ? envUrl
    : `${envUrl}/api`
  : null;
export const IS_ONLINE_CONFIGURED = API_URL !== null;

const api = axios.create({
  baseURL: API_URL ?? undefined,
  timeout: 4000,
  headers: { "Content-Type": "application/json" },
});

// Attach the JWT received at login so write routes accept the request.
api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem("snack_dyali_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
