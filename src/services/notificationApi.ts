import AsyncStorage from "@react-native-async-storage/async-storage";
import { requestJsonWithRetry } from "./apiClient";
import { endpoints, getApiBaseUrl } from "../config/apiConfig";
import {
  NOTIF_CACHE_KEY,
  PENDING_CACHE_KEY,
  TIPS_CACHE_KEY,
} from "../config/storageKeys";

export async function fetchNotifications(params: {
  shopcd: string;
  locationcd: string;
  role?: string;
}) {
  return requestJsonWithRetry(
    endpoints.notifications(),
    {
      method: "POST",
      body: params,
      baseUrl: getApiBaseUrl(),
      requiresAuth: true,
    },
    { retries: 2, baseDelayMs: 800, maxDelayMs: 6000, jitter: 0.2 }
  );
}

export async function markNotificationsRead(ids: number[]) {
  return requestJsonWithRetry(
    endpoints.notificationsRead(),
    {
      method: "POST",
      body: { ids },
      baseUrl: getApiBaseUrl(),
      requiresAuth: true,
    },
    { retries: 2, baseDelayMs: 800, maxDelayMs: 6000, jitter: 0.2 }
  );
}

export async function fetchTips(params: {
  shopcd: string;
  locationcd: string;
  role?: string;
}) {
  return requestJsonWithRetry(
    endpoints.tips(),
    {
      method: "POST",
      body: params,
      baseUrl: getApiBaseUrl(),
      requiresAuth: true,
    },
    { retries: 2, baseDelayMs: 800, maxDelayMs: 6000, jitter: 0.2 }
  );
}

export async function fetchPending(params: {
  shopcd: string;
  locationcd: string;
}) {
  return requestJsonWithRetry(
    endpoints.pending(),
    {
      method: "POST",
      body: params,
      baseUrl: getApiBaseUrl(),
      requiresAuth: true,
    },
    { retries: 2, baseDelayMs: 800, maxDelayMs: 6000, jitter: 0.2 }
  );
}

export async function getCachedNotifications() {
  const raw = await AsyncStorage.getItem(NOTIF_CACHE_KEY);
  return raw ? JSON.parse(raw) : null;
}

export async function setCachedNotifications(payload: any) {
  await AsyncStorage.setItem(NOTIF_CACHE_KEY, JSON.stringify(payload));
}

export async function getCachedPending() {
  const raw = await AsyncStorage.getItem(PENDING_CACHE_KEY);
  return raw ? JSON.parse(raw) : null;
}

export async function setCachedPending(payload: any) {
  await AsyncStorage.setItem(PENDING_CACHE_KEY, JSON.stringify(payload));
}

export async function getCachedTips() {
  const raw = await AsyncStorage.getItem(TIPS_CACHE_KEY);
  return raw ? JSON.parse(raw) : null;
}

export async function setCachedTips(payload: any) {
  await AsyncStorage.setItem(TIPS_CACHE_KEY, JSON.stringify(payload));
}
