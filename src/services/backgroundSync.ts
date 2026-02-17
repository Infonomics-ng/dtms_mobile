import * as TaskManager from "expo-task-manager";
import * as BackgroundTask from "expo-background-task";
import * as Battery from "expo-battery";
import * as Network from "expo-network";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SyncService } from "./syncService";
import {
  BACKGROUND_LAST_INCREMENTAL_KEY,
  BACKGROUND_LAST_FULL_KEY,
  BACKGROUND_LAST_RUN_KEY,
  SETTINGS_KEY,
} from "../config/storageKeys";

const TASK_NAME = "BACKGROUND_SYNC_TASK";

const DEFAULT_SYNC_CONFIG = {
  syncAutoEnabled: true,
  syncIncrementalIntervalHours: 4,
  syncDayStartHour: 6,
  syncDayEndHour: 22,
  syncFullSyncHour: 2,
  syncFullSyncMaxAgeDays: 1,
  syncRequireWifiCharging: true,
};

const hoursSince = (iso?: string | null) => {
  if (!iso) return Number.POSITIVE_INFINITY;
  const then = new Date(iso).getTime();
  const now = Date.now();
  return (now - then) / (1000 * 60 * 60);
};

const daysSince = (iso?: string | null) => {
  if (!iso) return Number.POSITIVE_INFINITY;
  const then = new Date(iso).getTime();
  const now = Date.now();
  return (now - then) / (1000 * 60 * 60 * 24);
};

const isDaytime = (now: Date, cfg: typeof DEFAULT_SYNC_CONFIG) => {
  const h = now.getHours();
  return h >= cfg.syncDayStartHour && h < cfg.syncDayEndHour;
};

const isNightlyWindow = (now: Date, cfg: typeof DEFAULT_SYNC_CONFIG) =>
  now.getHours() === cfg.syncFullSyncHour;

const loadSyncConfig = async () => {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SYNC_CONFIG;
    const parsed = JSON.parse(raw);
    const cfg = { ...DEFAULT_SYNC_CONFIG, ...parsed };
    return {
      ...cfg,
      syncAutoEnabled: Boolean(cfg.syncAutoEnabled),
      syncIncrementalIntervalHours: Number(cfg.syncIncrementalIntervalHours) || DEFAULT_SYNC_CONFIG.syncIncrementalIntervalHours,
      syncDayStartHour: Number(cfg.syncDayStartHour) || DEFAULT_SYNC_CONFIG.syncDayStartHour,
      syncDayEndHour: Number(cfg.syncDayEndHour) || DEFAULT_SYNC_CONFIG.syncDayEndHour,
      syncFullSyncHour: Number(cfg.syncFullSyncHour) || DEFAULT_SYNC_CONFIG.syncFullSyncHour,
      syncFullSyncMaxAgeDays: Number(cfg.syncFullSyncMaxAgeDays) || DEFAULT_SYNC_CONFIG.syncFullSyncMaxAgeDays,
      syncRequireWifiCharging: Boolean(cfg.syncRequireWifiCharging),
    };
  } catch {
    return DEFAULT_SYNC_CONFIG;
  }
};

const isWifiAndCharging = async () => {
  try {
    const network = await Network.getNetworkStateAsync();
    const isWifi =
      !!network.isConnected && network.type === Network.NetworkStateType.WIFI;
    const power = await Battery.getPowerStateAsync();
    const charging =
      power.batteryState === Battery.BatteryState.CHARGING ||
      power.batteryState === Battery.BatteryState.FULL;
    return isWifi && charging;
  } catch {
    return false;
  }
};

const shouldRunIncremental = async (now: Date, cfg: typeof DEFAULT_SYNC_CONFIG) => {
  if (!isDaytime(now, cfg)) return false;
  const last = await AsyncStorage.getItem(BACKGROUND_LAST_INCREMENTAL_KEY);
  return hoursSince(last) >= cfg.syncIncrementalIntervalHours;
};

const shouldRunFull = async (now: Date, cfg: typeof DEFAULT_SYNC_CONFIG) => {
  if (!isNightlyWindow(now, cfg)) return false;
  const last = await AsyncStorage.getItem(BACKGROUND_LAST_FULL_KEY);
  return daysSince(last) >= cfg.syncFullSyncMaxAgeDays;
};

TaskManager.defineTask(TASK_NAME, async () => {
  try {
    const now = new Date();
    await AsyncStorage.setItem(BACKGROUND_LAST_RUN_KEY, now.toISOString());
    console.log(`Background sync fired at ${now.toISOString()}`);
    const cfg = await loadSyncConfig();
    if (!cfg.syncAutoEnabled) {
      return BackgroundTask.BackgroundTaskResult.Success;
    }

    const runFull = await shouldRunFull(now, cfg);
    const canFullSync = cfg.syncRequireWifiCharging ? await isWifiAndCharging() : true;
    if (runFull && canFullSync) {
      await SyncService.syncAll({ full: true, includeInventory: true });
      await AsyncStorage.setItem(BACKGROUND_LAST_FULL_KEY, now.toISOString());
      return BackgroundTask.BackgroundTaskResult.Success;
    }

    const runIncremental = await shouldRunIncremental(now, cfg);
    if (runIncremental) {
      await SyncService.syncAll({ full: false, includeInventory: false });
      await AsyncStorage.setItem(BACKGROUND_LAST_INCREMENTAL_KEY, now.toISOString());
      return BackgroundTask.BackgroundTaskResult.Success;
    }

    return BackgroundTask.BackgroundTaskResult.Success;
  } catch (error) {
    console.warn("Background sync failed:", error);
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

export const registerBackgroundSync = async () => {
  const status = await BackgroundTask.getStatusAsync();
  if (
    status === BackgroundTask.BackgroundTaskStatus.Restricted
  ) {
    return;
  }

  const registered = await TaskManager.isTaskRegisteredAsync(TASK_NAME);
  if (!registered) {
    await BackgroundTask.registerTaskAsync(TASK_NAME, {
      minimumInterval: 60, // minutes
    });
  }
};

export const unregisterBackgroundSync = async () => {
  const registered = await TaskManager.isTaskRegisteredAsync(TASK_NAME);
  if (registered) {
    await BackgroundTask.unregisterTaskAsync(TASK_NAME);
  }
};

export const getLastBackgroundRun = async (): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem(BACKGROUND_LAST_RUN_KEY);
  } catch {
    return null;
  }
};
