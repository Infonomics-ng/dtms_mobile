import AsyncStorage from "@react-native-async-storage/async-storage";
import { requestJsonWithRetry } from "./apiClient";
import { endpoints, getApiBaseUrl } from "../config/apiConfig";
import {
  HOME_SUMMARY_PREFIX,
  HOME_RECENT_PREFIX,
  HOME_REFRESH_FLAG,
} from "../config/storageKeys";

type SummaryCache = {
  forDate: string;
  asOf: string;
  isEmptyToday?: boolean;
  data: {
    salesCount: number;
    salesTotal: number;
    averageSale: number;
    topItems?: Array<{ itemcd: string; itemname: string; qty: number; amount: number }>;
  } | null;
};

type RecentCache = {
  asOf: string;
  isEmptyToday?: boolean;
  data: Array<{
    customercd: string;
    customername: string;
    salesCount: number;
    totalAmount: number;
    lastSaleDate: string;
  }>;
};

const summaryKey = (shopcd: string, locationcd: string, date: string) =>
  `${HOME_SUMMARY_PREFIX}:${shopcd}:${locationcd}:${date}`;

const recentKey = (shopcd: string, locationcd: string) =>
  `${HOME_RECENT_PREFIX}:${shopcd}:${locationcd}`;

export async function getCachedHomeSummary(shopcd: string, locationcd: string, date: string) {
  const raw = await AsyncStorage.getItem(summaryKey(shopcd, locationcd, date));
  return raw ? (JSON.parse(raw) as SummaryCache) : null;
}

export async function setCachedHomeSummary(
  shopcd: string,
  locationcd: string,
  date: string,
  payload: SummaryCache
) {
  await AsyncStorage.setItem(summaryKey(shopcd, locationcd, date), JSON.stringify(payload));
}

export async function getCachedRecentSales(shopcd: string, locationcd: string) {
  const raw = await AsyncStorage.getItem(recentKey(shopcd, locationcd));
  return raw ? (JSON.parse(raw) as RecentCache) : null;
}

export async function setCachedRecentSales(
  shopcd: string,
  locationcd: string,
  payload: RecentCache
) {
  await AsyncStorage.setItem(recentKey(shopcd, locationcd), JSON.stringify(payload));
}

export async function fetchHomeSummary(shopcd: string, locationcd: string, date: string) {
  return requestJsonWithRetry(
    endpoints.homeSummary(),
    {
      method: "POST",
      body: { shopcd, locationcd, date },
      baseUrl: getApiBaseUrl(),
      requiresAuth: true,
    },
    { retries: 2, baseDelayMs: 800, maxDelayMs: 6000, jitter: 0.2 }
  );
}

export async function fetchRecentSales(shopcd: string, locationcd: string, limit = 10) {
  return requestJsonWithRetry(
    endpoints.homeRecentSales(),
    {
      method: "POST",
      body: { shopcd, locationcd, limit },
      baseUrl: getApiBaseUrl(),
      requiresAuth: true,
    },
    { retries: 2, baseDelayMs: 800, maxDelayMs: 6000, jitter: 0.2 }
  );
}

export async function updateHomeCacheOnSale(params: {
  shopcd: string;
  locationcd: string;
  customername: string;
  customercd?: string;
  total: number;
  transdate: string;
  forDate: string;
}) {
  const { shopcd, locationcd, customername, customercd, total, transdate, forDate } = params;

  const summaryCache = await getCachedHomeSummary(shopcd, locationcd, forDate);
  const now = new Date().toISOString();
  const updatedSummary: SummaryCache = summaryCache
    ? {
        ...summaryCache,
        asOf: now,
        isEmptyToday: false,
        data: summaryCache.data
          ? {
              ...summaryCache.data,
              salesCount: (summaryCache.data.salesCount || 0) + 1,
              salesTotal: (summaryCache.data.salesTotal || 0) + total,
              averageSale: summaryCache.data.salesCount
                ? Math.round(((summaryCache.data.salesTotal || 0) + total) / ((summaryCache.data.salesCount || 0) + 1))
                : total,
            }
          : {
              salesCount: 1,
              salesTotal: total,
              averageSale: total,
              topItems: [],
            },
      }
    : {
        forDate,
        asOf: now,
        isEmptyToday: false,
        data: {
          salesCount: 1,
          salesTotal: total,
          averageSale: total,
          topItems: [],
        },
      };

  await setCachedHomeSummary(shopcd, locationcd, forDate, updatedSummary);

  const recentCache = await getCachedRecentSales(shopcd, locationcd);
  const existing = recentCache?.data || [];
  const updatedList = [
    {
      customercd: customercd || "COD",
      customername,
      salesCount: 1,
      totalAmount: total,
      lastSaleDate: transdate,
    },
    ...existing.filter((row) => row.customercd !== (customercd || "COD")),
  ].slice(0, 10);

  await setCachedRecentSales(shopcd, locationcd, {
    asOf: now,
    isEmptyToday: false,
    data: updatedList,
  });

  await AsyncStorage.setItem(HOME_REFRESH_FLAG, "1");
}

export async function shouldRefreshHomeOnce(): Promise<boolean> {
  const flag = await AsyncStorage.getItem(HOME_REFRESH_FLAG);
  return flag === "1";
}

export async function clearHomeRefreshFlag(): Promise<void> {
  await AsyncStorage.removeItem(HOME_REFRESH_FLAG);
}
