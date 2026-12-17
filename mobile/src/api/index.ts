// Online-first with offline fallback:
// - EXPO_PUBLIC_API_URL set + backend reachable -> real API (PostgreSQL)
// - otherwise -> local AsyncStorage menu (offline, like the current APK)
import localApi from "./localApi";
import realApi, { IS_ONLINE_CONFIGURED } from "./axios";

// After a network failure, stay offline for a short cooldown instead of
// waiting for a timeout on every request.
let offlineUntil = 0;
const COOLDOWN_MS = 30000;

function isNetworkError(error: any): boolean {
  return !error?.response; // no HTTP response = backend unreachable
}

async function withFallback<T>(
  online: () => Promise<T>,
  offline: () => Promise<T>
): Promise<T> {
  if (!IS_ONLINE_CONFIGURED || Date.now() < offlineUntil) return offline();
  try {
    return await online();
  } catch (error) {
    if (isNetworkError(error)) {
      offlineUntil = Date.now() + COOLDOWN_MS;
      return offline();
    }
    throw error; // real HTTP error (401, 400...) is shown to the user
  }
}

const api = {
  get: (url: string) =>
    withFallback<{ data: any }>(() => realApi.get(url), () => localApi.get(url)),
  post: (url: string, body: any) =>
    withFallback<{ data: any }>(() => realApi.post(url, body), () => localApi.post(url, body)),
  put: (url: string, body: any) =>
    withFallback<{ data: any }>(() => realApi.put(url, body), () => localApi.put(url, body)),
  delete: (url: string) =>
    withFallback<{ data: any }>(() => realApi.delete(url), () => localApi.delete(url)),
};

export { IS_ONLINE_CONFIGURED };
export default api;
