import { requestJsonWithRetry } from "./apiClient";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { endpoints, getApiBaseUrl } from "../config/apiConfig";
import {
  REPORT_DASH_PREFIX,
  REPORT_REFRESH_PREFIX,
} from "../config/storageKeys";

type ReportCache = {
  asOf: string;
  baseDate?: string;
  scope: "my" | "store";
  data: any;
};

const reportKey = (shopcd: string, locationcd: string, scope: "my" | "store", date: string) =>
  `${REPORT_DASH_PREFIX}:${shopcd}:${locationcd}:${scope}:${date}`;

export async function getCachedReportsDashboard(
  shopcd: string,
  locationcd: string,
  scope: "my" | "store",
  date: string
) {
  const raw = await AsyncStorage.getItem(reportKey(shopcd, locationcd, scope, date));
  return raw ? (JSON.parse(raw) as ReportCache) : null;
}

export async function setCachedReportsDashboard(
  shopcd: string,
  locationcd: string,
  scope: "my" | "store",
  date: string,
  payload: ReportCache
) {
  await AsyncStorage.setItem(reportKey(shopcd, locationcd, scope, date), JSON.stringify(payload));
}

const refreshKey = (scope: "my" | "store") => `${REPORT_REFRESH_PREFIX}:${scope}`;

export async function markReportsRefreshNeeded(scope: "my" | "store") {
  await AsyncStorage.setItem(refreshKey(scope), "1");
}

export async function markReportsRefreshNeededAll() {
  await AsyncStorage.setItem(refreshKey("my"), "1");
  await AsyncStorage.setItem(refreshKey("store"), "1");
}

export async function shouldRefreshReportsOnce(scope: "my" | "store") {
  const flag = await AsyncStorage.getItem(refreshKey(scope));
  return flag === "1";
}

export async function clearReportsRefreshFlag(scope: "my" | "store") {
  await AsyncStorage.removeItem(refreshKey(scope));
}

export async function fetchReportsDashboard(params: {
  shopcd: string;
  locationcd: string;
  asOfDate?: string;
  scope?: "my" | "store";
}) {
  const { shopcd, locationcd, asOfDate, scope } = params;
  return requestJsonWithRetry(
    endpoints.reportsDashboard(),
    {
      method: "POST",
      body: { shopcd, locationcd, asOfDate, scope },
      baseUrl: getApiBaseUrl(),
      requiresAuth: true,
    },
    { retries: 2, baseDelayMs: 800, maxDelayMs: 6000, jitter: 0.2 }
  );
}
