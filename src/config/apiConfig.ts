import Constants from "expo-constants";

export const POSSIBLE_HOSTS = {
  DEV: "http://192.168.100.8:4015",
  UAT: "http://10.13.104.163:4015",
  LOCAL: "http://0.0.0.0:4015",
} as const;

export type ApiEnv = keyof typeof POSSIBLE_HOSTS;

const rawEnv =
  Constants?.expoConfig?.extra?.API_ENV ||
  Constants?.manifest?.extra?.API_ENV ||
  "UAT";

const normalizedEnv =
  typeof rawEnv === "string" ? rawEnv.toUpperCase() : "UAT";

export const API_ENV: ApiEnv =
  normalizedEnv in POSSIBLE_HOSTS
    ? (normalizedEnv as ApiEnv)
    : "UAT";

const trimSlash = (value: string) => String(value || "").trim().replace(/\/+$/, "");

export const DEFAULT_API_HOST = trimSlash(POSSIBLE_HOSTS[API_ENV]);
let activeApiHost = DEFAULT_API_HOST;

export let API_BASE_URL = `${activeApiHost}/api/v1`;
export let API_MOBILE_BASE_URL = `${API_BASE_URL}/m`;

export function normalizeApiHost(input: string): string {
  const raw = String(input || "").trim();
  if (!raw) return DEFAULT_API_HOST;
  const withProto = /^https?:\/\//i.test(raw) ? raw : `http://${raw}`;
  return trimSlash(withProto);
}

export function setApiHost(nextHost: string) {
  activeApiHost = normalizeApiHost(nextHost);
  API_BASE_URL = `${activeApiHost}/api/v1`;
  API_MOBILE_BASE_URL = `${API_BASE_URL}/m`;
}

export function resetApiHostToDefault() {
  setApiHost(DEFAULT_API_HOST);
}

export function getApiHost() {
  return activeApiHost;
}

export function getApiBaseUrl() {
  return API_BASE_URL;
}

export function getApiMobileBaseUrl() {
  return API_MOBILE_BASE_URL;
}

export const endpoints = {
  login: () => "/login",
  sales: () => "/m/sales",
  sync: (key: string) => `/m/sync/${key}`,
  syncStatus: () => "/m/syncstatus",
  productSearch: () => "/productsearch",
  shopCustomersList: () => "/shopcustomers/list",
  shopCustomersSearch: () => "/shopcustomers/search",
  shopCustomersAdd: () => "/shopcustomers/add",
  shopCustomersRemove: () => "/shopcustomers/remove",
  inventoryItem: () => "/inventory/item",
  inventorySearch: () => "/inventory/search",
  homeSummary: () => "/m/home/summary",
  homeRecentSales: () => "/m/home/recent-sales",
  notifications: () => "/m/notifications",
  notificationsRead: () => "/m/notifications/read",
  tips: () => "/m/tips",
  pending: () => "/m/pending",
  reportsDashboard: () => "/m/reports/dashboard",
  dealerGrnList: () => "/qrysalesdtl",
  receiveTradeGrn: () => "/receivetradegrn",
};
