// SettingsProvider.tsx
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type StoreInfo = {
  storecd: string;
  storeName: string;
  locationcd?: string;
  locationName?: string;
  subtitle?: string;
  prylocation_flag?: number;
};

type SettingsState = {
  firsEnabled: boolean;          // ✅ FIRS compliance toggle
  firsToggleAllowed: boolean;    // ✅ backend may lock it later
  defaultStore?: StoreInfo | null;
  availableStores?: StoreInfo[];
  syncAutoEnabled: boolean;
  syncIncrementalIntervalHours: number;
  syncDayStartHour: number;
  syncDayEndHour: number;
  syncFullSyncHour: number;
  syncFullSyncMaxAgeDays: number;
  syncRequireWifiCharging: boolean;
  autoShowMiniCart: boolean;
  // Add other app-wide settings here
};

type SettingsCtx = SettingsState & {
  setFirsEnabled: (v: boolean) => Promise<void>;
  setDefaultStore: (store: StoreInfo | null) => Promise<void>;
  clearDefaultStore: () => Promise<void>;
  setAvailableStores: (stores: StoreInfo[]) => Promise<void>;
  updateSyncConfig: (next: Partial<SettingsState>) => Promise<void>;
  hydrateSettings: () => Promise<void>;
  refreshFromServer: () => Promise<void>;
};
 // mock backend pull
const SettingsContext = createContext<SettingsCtx | null>(null);

const SETTINGS_KEY = "APP_SETTINGS_V1";
const STORE_KEY = "APP_DEFAULT_STORE_V1";
const STORES_KEY = "APP_AVAILABLE_STORES_V1";
const KEY_AVAILABLE = "availableStores";
const KEY_DEFAULT = "defaultStore";

const DEFAULTS: SettingsState = {
  firsEnabled: false,
  firsToggleAllowed: true,
  defaultStore: undefined,
  availableStores: [],
  syncAutoEnabled: true,
  syncIncrementalIntervalHours: 4,
  syncDayStartHour: 6,
  syncDayEndHour: 22,
  syncFullSyncHour: 2,
  syncFullSyncMaxAgeDays: 1,
  syncRequireWifiCharging: true,
  autoShowMiniCart: true,
};

async function mockFetchSettingsFromServer(): Promise<Partial<SettingsState>> {
  // 🔧 Later: call your real backend. For now, keep it stable.
  // Example: backend can force enabled and/or lock toggle.
  return { 
  };
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<SettingsState>(DEFAULTS);
  const [booted, setBooted] = useState(false);

  const hydrateSettings = async () => {
    try {
      const raw = await AsyncStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        setState((p) => ({ ...p, ...saved }));
      }

      const storeRaw = (await AsyncStorage.getItem(KEY_DEFAULT)) || (await AsyncStorage.getItem(STORE_KEY));
      const storesRaw = (await AsyncStorage.getItem(KEY_AVAILABLE)) || (await AsyncStorage.getItem(STORES_KEY));

      const parsedStores = storesRaw ? JSON.parse(storesRaw) : [];
      const parsedDefault = storeRaw ? JSON.parse(storeRaw) : null;

      setState((p) => ({
        ...p,
        availableStores: Array.isArray(parsedStores) ? parsedStores : [],
        defaultStore: parsedDefault ?? null,
      }));

      if (!parsedDefault && Array.isArray(parsedStores) && parsedStores.length > 0) {
        const primary = parsedStores.find((s: any) => Number(s.prylocation_flag) === 1);
        let chosen: any = null;
        if (parsedStores.length === 1) {
          chosen = parsedStores[0];
        } else if (primary) {
          chosen = primary;
        }
        if (chosen) {
          setState((p) => ({ ...p, defaultStore: chosen }));
          await AsyncStorage.setItem(KEY_DEFAULT, JSON.stringify(chosen));
          await AsyncStorage.setItem(STORE_KEY, JSON.stringify(chosen));
        }
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  };

  useEffect(() => {
    (async () => {
      await hydrateSettings();
      setBooted(true);
    })();
  }, []);

  const persistSettings = async (next: Partial<SettingsState>) => {
    const newState = { ...state, ...next };
    setState(newState);
    try {
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify({
        firsEnabled: newState.firsEnabled,
        firsToggleAllowed: newState.firsToggleAllowed,
        syncAutoEnabled: newState.syncAutoEnabled,
        syncIncrementalIntervalHours: newState.syncIncrementalIntervalHours,
        syncDayStartHour: newState.syncDayStartHour,
        syncDayEndHour: newState.syncDayEndHour,
        syncFullSyncHour: newState.syncFullSyncHour,
        syncFullSyncMaxAgeDays: newState.syncFullSyncMaxAgeDays,
        syncRequireWifiCharging: newState.syncRequireWifiCharging,
        autoShowMiniCart: newState.autoShowMiniCart,
      }));
    } catch (error) {
      console.error('Failed to persist settings:', error);
    }
  };

  const setFirsEnabled = async (v: boolean) => {
    await persistSettings({ firsEnabled: v });
  };

  const updateSyncConfig = async (next: Partial<SettingsState>) => {
    await persistSettings(next);
  };

  const setDefaultStore = async (store: StoreInfo | null) => {
    const newState = { ...state, defaultStore: store || null };
    setState(newState);
    try {
      if (store) {
        await AsyncStorage.setItem(KEY_DEFAULT, JSON.stringify(store));
        await AsyncStorage.setItem(STORE_KEY, JSON.stringify(store));
      } else {
        await AsyncStorage.removeItem(KEY_DEFAULT);
        await AsyncStorage.removeItem(STORE_KEY);
      }
    } catch (error) {
      console.error('Failed to persist store:', error);
    }
  };

  const setAvailableStores = async (stores: StoreInfo[]) => {
    const newState = { ...state, availableStores: stores };
    setState(newState);
    try {
      await AsyncStorage.setItem(KEY_AVAILABLE, JSON.stringify(stores));
      await AsyncStorage.setItem(STORES_KEY, JSON.stringify(stores));
      if (!newState.defaultStore && stores.length > 0) {
        const primary = stores.find((s: any) => Number(s.prylocation_flag) === 1);
        let chosen: any = null;
        if (stores.length === 1) {
          chosen = stores[0];
        } else if (primary) {
          chosen = primary;
        }
        if (chosen) {
          await AsyncStorage.setItem(KEY_DEFAULT, JSON.stringify(chosen));
          await AsyncStorage.setItem(STORE_KEY, JSON.stringify(chosen));
          setState((p) => ({ ...p, defaultStore: chosen }));
        }
      }
    } catch (error) {
      console.error('Failed to persist stores:', error);
    }
  };

  const clearDefaultStore = async () => {
    const newState = { ...state, defaultStore: null };
    setState(newState);
    try {
      await AsyncStorage.removeItem(KEY_DEFAULT);
      await AsyncStorage.removeItem(STORE_KEY);
    } catch (error) {
      console.error('Failed to clear store:', error);
    }
  };

  const refreshFromServer = async () => {
    const server = await mockFetchSettingsFromServer();
    await persistSettings(server);
    
    // Also update store if provided by server
    if (server.defaultStore) {
      await setDefaultStore(server.defaultStore);
    }
  };

  const value = useMemo(
    () => ({
      ...state,
      setFirsEnabled,
      setDefaultStore,
      clearDefaultStore,
      setAvailableStores,
      updateSyncConfig,
      hydrateSettings,
      refreshFromServer,
    }),
    [state]
  );

  // Optional: block rendering until loaded (prevents flicker)
  if (!booted) return null;

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useAppSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useAppSettings must be used inside SettingsProvider");
  return ctx;
}
