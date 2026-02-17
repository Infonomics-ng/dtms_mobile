import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  requestJson,
  setAuthTokenProvider,
  setUnauthorizedHandler,
  resetSessionExpired,
  stringifyError,
} from "./apiClient";
import { endpoints, getApiMobileBaseUrl } from "../config/apiConfig";
import {
  STORE_KEY,
  STORES_KEY,
  KEY_AVAILABLE,
  KEY_DEFAULT,
  AUTH_TOKEN_KEY,
  USER_DATA_KEY,
} from "../config/storageKeys";

let authToken = null;
let userData = null;

export const login = async (username, password) => {
  try {
    console.log("Logging in...");
    resetSessionExpired();

    const data = await requestJson(endpoints.login(), {
      method: "POST",
      body: { email: username, password },
      baseUrl: getApiMobileBaseUrl(),
      requiresAuth: false,
      notify: false,
    });

    authToken = data.token || data.accessToken;
    userData = data.user ?? data.dataValues ?? data.data?.user ?? null;
    resetSessionExpired();

    if (authToken) {
      await AsyncStorage.setItem(AUTH_TOKEN_KEY, authToken);
      await AsyncStorage.setItem(USER_DATA_KEY, JSON.stringify(userData));
    }

    const locations = Array.isArray(data?.user?.location) ? data.user.location : [];
    const stores = locations.map((loc) => ({
      storecd: loc.shopcd,
      storeName: loc.shopname,
      locationcd: loc.locationcd,
      locationName: loc.locationname,
      subtitle: loc.locationname,
      prylocation_flag: loc.prylocation_flag,
    }));

    if (stores.length > 0) {
      await AsyncStorage.setItem(STORES_KEY, JSON.stringify(stores));
      await AsyncStorage.setItem(KEY_AVAILABLE, JSON.stringify(stores));
      if (stores.length === 1) {
        await AsyncStorage.setItem(STORE_KEY, JSON.stringify(stores[0]));
        await AsyncStorage.setItem(KEY_DEFAULT, JSON.stringify(stores[0]));
      } else {
        const primary = stores.find((s) => Number(s.prylocation_flag) === 1);
        if (primary) {
          await AsyncStorage.setItem(STORE_KEY, JSON.stringify(primary));
          await AsyncStorage.setItem(KEY_DEFAULT, JSON.stringify(primary));
        }
      }
    }

    console.log("Login successful");
    return { success: true, data };
  } catch (error) {
    const errorDetails = stringifyError(error);
    console.error("Login error details:", errorDetails);
    return { success: false, error: error?.message || "Login failed", errorDetails };
  }
};

export const getAuthToken = () => authToken;

export const setAuthToken = (token) => {
  authToken = token;
};

export const logout = async () => {
  authToken = null;
  userData = null;
  await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
  await AsyncStorage.removeItem(USER_DATA_KEY);
  console.log("Logged out");
};

export const isAuthenticated = async () => {
  if (authToken) return true;

  const savedToken = await AsyncStorage.getItem(AUTH_TOKEN_KEY);
  if (savedToken) {
    authToken = savedToken;
    const savedUser = await AsyncStorage.getItem(USER_DATA_KEY);
    userData = savedUser ? JSON.parse(savedUser) : null;
    return true;
  }

  return false;
};

setAuthTokenProvider(() => authToken);
setUnauthorizedHandler(async () => {
  await logout();
});
