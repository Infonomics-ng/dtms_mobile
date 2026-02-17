// services/syncService.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { upsertProducts, ApiProduct, getProductsLastSync, setProductsLastSync } from '../utils/sync/productStorage';
import { upsertCustomers, ApiCustomer, getCustomersLastSync, setCustomersLastSync } from '../utils/sync/customerStorage';
import { replaceInventory } from '../utils/sync/inventoryStorage';
import { requestJsonWithRetry } from './apiClient';
import { endpoints, getApiBaseUrl } from '../config/apiConfig';
import {
  SYNC_STATUS_KEY,
  SYNC_ITEMS_KEY,
  STORE_KEY,
  KEY_DEFAULT,
  DEVICE_ID_KEY,
  SYNC_STATUS_QUEUE_KEY,
} from '../config/storageKeys';

const SYNC_RETRY = { retries: 3, baseDelayMs: 1000, maxDelayMs: 30000, jitter: 0.2 };

export interface SyncResult {
  success: boolean;
  message: string;
  timestamp: Date;
  itemsSynced: number;
  totalItems: number;
  errors?: string[];
}

export type SyncStatus = "PENDING" | "DOWNLOADING" | "DOWNLOADED" | "FAILED";

export interface SyncItemConfig {
  key: string;
  label: string;
  storageKey?: string;
  requiresAuth?: boolean;
}

export const SYNC_ITEMS_CONFIG: SyncItemConfig[] = [
  { 
    key: "product", 
    label: "Product Prices", 
    storageKey: 'products',
    requiresAuth: true
  },
  { 
    key: "customer", 
    label: "Customer", 
    storageKey: 'customers',
    requiresAuth: true
  },
  { 
    key: "inventory", 
    label: "Inventory", 
    storageKey: 'inventory',
    requiresAuth: true
  },
  // Other endpoints are commented out until their API endpoints are ready.
  // { key: "price_master", label: "Price Master", storageKey: 'price_master' },
  // { key: "supplier", label: "Supplier", storageKey: 'suppliers' },
  // { key: "categories", label: "Categories", storageKey: 'categories' },
  // { key: "bill_series", label: "Bill Series", storageKey: 'bill_series' },
  // { key: "stock", label: "Stock", storageKey: 'stock' },
  // { key: "sales_return", label: "Sales Return", storageKey: 'sales_return' },
  // { key: "monthly_plan", label: "Monthly Plan", storageKey: 'monthly_plan' },
  // { key: "data_dictionary", label: "Data Dictionary", storageKey: 'data_dictionary' },
  // { key: "beat_master", label: "BeatMaster", storageKey: 'beat_master' },
  // { key: "retailer_master", label: "Retailer Master", storageKey: 'retailers' },
  // { key: "distributor_master", label: "Distributor Master", storageKey: 'distributors' },
  // { key: "geo_master", label: "GeoMaster", storageKey: 'geo_master' },
  // { key: "market_config", label: "MarketConfigMaster", storageKey: 'market_config' },
  // { key: "attribute_master", label: "AttributeMaster", storageKey: 'attributes' },
];

export class SyncService {
  private static async getStatusQueue(): Promise<any[]> {
    try {
      const raw = await AsyncStorage.getItem(SYNC_STATUS_QUEUE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private static async saveStatusQueue(queue: any[]): Promise<void> {
    await AsyncStorage.setItem(SYNC_STATUS_QUEUE_KEY, JSON.stringify(queue));
  }

  private static async enqueueStatus(payload: any): Promise<void> {
    const queue = await this.getStatusQueue();
    queue.push(payload);
    await this.saveStatusQueue(queue);
  }

  private static async flushStatusQueue(): Promise<void> {
    const queue = await this.getStatusQueue();
    if (queue.length === 0) return;
    const remaining: any[] = [];
    for (const payload of queue) {
      try {
        await this.fetchWithAuth(endpoints.syncStatus(), "POST", payload);
      } catch (error) {
        remaining.push(payload);
      }
    }
    await this.saveStatusQueue(remaining);
  }
  private static async getDeviceId(): Promise<string> {
    try {
      const existing = await AsyncStorage.getItem(DEVICE_ID_KEY);
      if (existing) return existing;
      const created = `device-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      await AsyncStorage.setItem(DEVICE_ID_KEY, created);
      return created;
    } catch (error) {
      console.error('Failed to read device id:', error);
      return `device-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    }
  }

  private static async getDefaultStoreForSync(): Promise<{
    storecd: string;
    storeName: string;
    locationcd?: string;
    locationName?: string;
  } | null> {
    try {
      const raw = (await AsyncStorage.getItem(KEY_DEFAULT)) || (await AsyncStorage.getItem(STORE_KEY));
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (error) {
      console.error('Failed to read default store for sync:', error);
      return null;
    }
  }

  private static async fetchWithAuth(endpoint: string, method: 'GET' | 'POST' = 'POST', body?: any) {
    const apiBaseUrl = getApiBaseUrl();
    console.log(`Calling API: ${apiBaseUrl}${endpoint}`);
    return requestJsonWithRetry(endpoint, {
      method,
      body,
      baseUrl: apiBaseUrl,
      requiresAuth: true,
    }, {
      ...SYNC_RETRY,
      onRetry: (info: { attempt: number; retries: number; waitMs: number; error: unknown; path: string }) => {
        const message = info.error instanceof Error ? info.error.message : String(info.error);
        console.log(`Retry ${info.attempt}/${info.retries} for ${info.path} in ${info.waitMs}ms (${message})`);
      },
    });
  }

  static async syncItem(item: SyncItemConfig, options?: { full?: boolean }): Promise<{ 
    success: boolean; 
    data?: any; 
    error?: string;
    count?: number;
  }> {
    let syncRequestId: number | null = null;
    let deviceId: string | null = null;
    let store: { storecd: string; storeName: string; locationcd?: string; locationName?: string } | null = null;
    try {
      console.log(`🔄 Starting sync for: ${item.label}`);
      
      let body: any = undefined;
      store = await this.getDefaultStoreForSync();
      if (!store?.storecd || !store?.locationcd) {
        throw new Error('Default store not set. Please login again.');
      }
      deviceId = await this.getDeviceId();
      body = {
        shopcd: store.storecd,
        locationcd: store.locationcd,
        deviceId,
      };
      if (item.key === 'product') {
        if (!options?.full) {
          const lastSync = await getProductsLastSync();
          body.updatedSince = lastSync ?? null;
        } else {
          body.full = true;
        }
      } else if (item.key === 'customer') {
        if (!options?.full) {
          const lastSync = await getCustomersLastSync(store.storecd);
          body.updatedSince = lastSync ?? null;
        } else {
          body.full = true;
        }
      } else if (item.key === 'inventory') {
        if (options?.full) {
          body.full = true;
        }
      }

      const syncRequest = await this.fetchWithAuth(
        endpoints.sync(item.key),
        'POST',
        body
      );
      syncRequestId = syncRequest?.syncRequestId ?? null;
      const data = syncRequest?.data ?? [];
      const serverTime = syncRequest?.serverTime;
      
      if (item.key === 'product') {
        // Handle products specifically
        if (!Array.isArray(data)) {
          throw new Error(`Expected array of products but got: ${typeof data}`);
        }
        
        const apiProducts: ApiProduct[] = data;
        console.log(`📦 Received ${apiProducts.length} products from API`);
        
        await upsertProducts(apiProducts, { serverTime });
        
        console.log(`✅ Products sync complete. Synced ${apiProducts.length} items.`);

        // Server feedback: finalize sync_history/device_sync_state after local upsert.
        if (serverTime) {
          await setProductsLastSync(serverTime);
        }
        if (syncRequestId && deviceId && store) {
          const statusPayload = {
            syncRequestId,
            deviceId,
            shopcd: store.storecd,
            locationcd: store.locationcd,
            tableKey: item.key,
            status: "SUCCESS",
            recordCount: apiProducts.length,
            completedAt: new Date().toISOString(),
          };
          try {
            const statusRes = await this.fetchWithAuth(endpoints.syncStatus(), 'POST', statusPayload);
            console.log(`📬 Sync status response (${item.key}):`, statusRes);
          } catch (error) {
            await this.enqueueStatus(statusPayload);
          }
        }
        
        return { 
          success: true, 
          data: apiProducts, 
          count: apiProducts.length 
        };
      } else if (item.key === 'customer') {
        if (!Array.isArray(data)) {
          throw new Error(`Expected array of customers but got: ${typeof data}`);
        }
        const apiCustomers: ApiCustomer[] = data;
        console.log(`👥 Received ${apiCustomers.length} customers from API`);
        await upsertCustomers(apiCustomers, { serverTime, shopcd: store.storecd });
        if (serverTime) {
          await setCustomersLastSync(serverTime, store.storecd);
        }
        if (syncRequestId && deviceId && store) {
          const statusPayload = {
            syncRequestId,
            deviceId,
            shopcd: store.storecd,
            locationcd: store.locationcd,
            tableKey: item.key,
            status: "SUCCESS",
            recordCount: apiCustomers.length,
            completedAt: new Date().toISOString(),
          };
          try {
            const statusRes = await this.fetchWithAuth(endpoints.syncStatus(), 'POST', statusPayload);
            console.log(`📬 Sync status response (${item.key}):`, statusRes);
          } catch (error) {
            await this.enqueueStatus(statusPayload);
          }
        }
        return { 
          success: true, 
          data: apiCustomers, 
          count: apiCustomers.length 
        };
      } else if (item.key === 'inventory') {
        if (!Array.isArray(data)) {
          throw new Error(`Expected array of inventory rows but got: ${typeof data}`);
        }
        await replaceInventory(data as any[], store.storecd, store.locationcd || "");
        if (syncRequestId && deviceId && store) {
          const statusPayload = {
            syncRequestId,
            deviceId,
            shopcd: store.storecd,
            locationcd: store.locationcd,
            tableKey: item.key,
            status: "SUCCESS",
            recordCount: data.length,
            completedAt: new Date().toISOString(),
          };
          try {
            const statusRes = await this.fetchWithAuth(endpoints.syncStatus(), 'POST', statusPayload);
            console.log(`📬 Sync status response (${item.key}):`, statusRes);
          } catch (error) {
            await this.enqueueStatus(statusPayload);
          }
        }
        return {
          success: true,
          data,
          count: data.length,
        };
      } else {
        // For other endpoints, just store the raw response
        if (item.storageKey) {
          await AsyncStorage.setItem(item.storageKey, JSON.stringify({
            data,
            lastSync: new Date().toISOString()
          }));
        }
        // Server feedback for non-product tables after local storage.
        if (syncRequestId && deviceId && store) {
          const statusPayload = {
            syncRequestId,
            deviceId,
            shopcd: store.storecd,
            locationcd: store.locationcd,
            tableKey: item.key,
            status: "SUCCESS",
            recordCount: Array.isArray(data) ? data.length : 0,
            completedAt: new Date().toISOString(),
          };
          try {
            const statusRes = await this.fetchWithAuth(endpoints.syncStatus(), 'POST', statusPayload);
            console.log(`📬 Sync status response (${item.key}):`, statusRes);
          } catch (error) {
            await this.enqueueStatus(statusPayload);
          }
        }
        return { 
          success: true, 
          data,
          count: Array.isArray(data) ? data.length : 1
        };
      }
    } catch (error) {
      console.error(`❌ Error syncing ${item.label}:`, error);
      // Server feedback: mark sync failure for this request.
      if (syncRequestId && deviceId && store) {
        const statusPayload = {
          syncRequestId,
          deviceId,
          shopcd: store.storecd,
          locationcd: store.locationcd,
          tableKey: item.key,
          status: "FAILED",
          recordCount: 0,
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
          completedAt: new Date().toISOString(),
        };
        try {
          const statusRes = await this.fetchWithAuth(endpoints.syncStatus(), 'POST', statusPayload);
          console.log(`📬 Sync status response (${item.key}, failed):`, statusRes);
        } catch (statusError) {
          await this.enqueueStatus(statusPayload);
        }
      }
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error',
        count: 0
      };
    }
  }

  static async syncAll(options?: { full?: boolean; includeInventory?: boolean }): Promise<SyncResult> {
    const startTime = new Date();
    let itemsSynced = 0;
    const errors: string[] = [];
    const results: Record<string, { success: boolean; error?: string; count?: number }> = {};
    const includeInventory = options?.includeInventory !== false;
    
    try {
      await this.flushStatusQueue();
      // Update sync status to DOWNLOADING
      await this.updateSyncItemsStatus(SYNC_ITEMS_CONFIG.map(item => ({
        key: item.key,
        label: item.label,
        status: "DOWNLOADING" as SyncStatus
      })));
      
      for (const item of SYNC_ITEMS_CONFIG) {
        if (item.key === "inventory" && !includeInventory) {
          continue;
        }
        console.log(`\n--- Syncing ${item.label} ---`);
        const result = await this.syncItem(item, { full: options?.full });
        results[item.key] = result;
        
        if (result.success) {
          itemsSynced++;
          console.log(`✅ ${item.label}: Success (${result.count || 0} items)`);
        } else {
          errors.push(`${item.label}: ${result.error}`);
          console.log(`❌ ${item.label}: Failed - ${result.error}`);
        }
        
        // Update individual item status
        await this.updateSyncItemStatus(
          item.key,
          result.success ? "DOWNLOADED" : "FAILED"
        );
      }
      
      // Save overall sync status
      const syncStatus = {
        lastSync: new Date().toISOString(),
        itemsSynced,
        totalItems: SYNC_ITEMS_CONFIG.length,
        errors,
        results,
        timestamp: startTime.toISOString()
      };
      
      await AsyncStorage.setItem(SYNC_STATUS_KEY, JSON.stringify(syncStatus));
      
      console.log(`\n🎉 Sync complete: ${itemsSynced}/${SYNC_ITEMS_CONFIG.length} items successful`);
      
      return {
        success: itemsSynced === SYNC_ITEMS_CONFIG.length,
        message: itemsSynced === SYNC_ITEMS_CONFIG.length 
          ? 'All items synced successfully' 
          : `${itemsSynced}/${SYNC_ITEMS_CONFIG.length} items synced${errors.length > 0 ? ` with ${errors.length} errors` : ''}`,
        timestamp: startTime,
        itemsSynced,
        totalItems: SYNC_ITEMS_CONFIG.length,
        errors: errors.length > 0 ? errors : undefined
      };
    } catch (error) {
      console.error('❌ Sync process failed:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Sync process failed',
        timestamp: startTime,
        itemsSynced,
        totalItems: SYNC_ITEMS_CONFIG.length,
        errors: [`Process error: ${error instanceof Error ? error.message : 'Unknown'}`]
      };
    }
  }
  
  // ADD THESE MISSING METHODS:
  static async getSyncItemsStatus(): Promise<Array<{
    key: string;
    label: string;
    status: SyncStatus;
  }>> {
    try {
      const status = await AsyncStorage.getItem(SYNC_ITEMS_KEY);
      if (status) {
        const parsed = JSON.parse(status);
        const existing = Array.isArray(parsed) ? parsed : [];
        const byKey = new Map(existing.map((item: any) => [item.key, item]));
        return SYNC_ITEMS_CONFIG.map(item => ({
          key: item.key,
          label: item.label,
          status: (byKey.get(item.key)?.status as SyncStatus) || "PENDING",
        }));
      }

      // Return default status if not found
      return SYNC_ITEMS_CONFIG.map(item => ({
        key: item.key,
        label: item.label,
        status: "PENDING" as SyncStatus
      }));
    } catch (error) {
      console.error('Error getting sync items status:', error);
      return SYNC_ITEMS_CONFIG.map(item => ({
        key: item.key,
        label: item.label,
        status: "PENDING" as SyncStatus
      }));
    }
  }
  
  static async updateSyncItemsStatus(items: Array<{
    key: string;
    label: string;
    status: SyncStatus;
  }>): Promise<void> {
    try {
      await AsyncStorage.setItem(SYNC_ITEMS_KEY, JSON.stringify(items));
    } catch (error) {
      console.error('Error updating sync items status:', error);
    }
  }
  
  static async updateSyncItemStatus(key: string, status: SyncStatus): Promise<void> {
    try {
      // Local-only UI state update; backend sync status is posted in syncItem().
      const items = await this.getSyncItemsStatus();
      const updatedItems = items.map(item => 
        item.key === key ? { ...item, status } : item
      );
      await this.updateSyncItemsStatus(updatedItems);
    } catch (error) {
      console.error(`Error updating sync item status for ${key}:`, error);
    }
  }
  
  static async resetSyncStatus(): Promise<void> {
    try {
      const resetItems = SYNC_ITEMS_CONFIG.map(item => ({
        key: item.key,
        label: item.label,
        status: "PENDING" as SyncStatus
      }));
      await this.updateSyncItemsStatus(resetItems);
    } catch (error) {
      console.error('Error resetting sync status:', error);
    }
  }
  
  static async getLastSyncInfo(): Promise<{
    lastSync: string | null;
    itemsSynced: number;
    totalItems: number;
    errors?: string[];
    results?: Record<string, any>;
  }> {
    try {
      const status = await AsyncStorage.getItem(SYNC_STATUS_KEY);
      if (status) {
        const parsed = JSON.parse(status);
        return {
          lastSync: parsed.lastSync || null,
          itemsSynced: parsed.itemsSynced || 0,
          totalItems: parsed.totalItems || SYNC_ITEMS_CONFIG.length,
          errors: parsed.errors,
          results: parsed.results
        };
      }
      
      return { 
        lastSync: null, 
        itemsSynced: 0, 
        totalItems: SYNC_ITEMS_CONFIG.length 
      };
    } catch (error) {
      console.error('Error getting last sync info:', error);
      return { 
        lastSync: null, 
        itemsSynced: 0, 
        totalItems: SYNC_ITEMS_CONFIG.length 
      };
    }
  }
  
  static async isSyncNeeded(hoursThreshold: number = 24): Promise<boolean> {
    try {
      const { lastSync } = await this.getLastSyncInfo();
      
      if (!lastSync) return true;
      
      const lastSyncTime = new Date(lastSync);
      const now = new Date();
      const hoursSinceLastSync = (now.getTime() - lastSyncTime.getTime()) / (1000 * 60 * 60);
      
      return hoursSinceLastSync > hoursThreshold;
    } catch (error) {
      console.error('Error checking if sync is needed:', error);
      return true; // If we can't determine, assume sync is needed
    }
  }
  
  // Add this method to clear all sync data
  static async clearAllSyncData(): Promise<void> {
    try {
      await AsyncStorage.removeItem(SYNC_STATUS_KEY);
      await AsyncStorage.removeItem(SYNC_ITEMS_KEY);
      
      // Clear all sync items data
      for (const item of SYNC_ITEMS_CONFIG) {
        if (item.storageKey) {
          await AsyncStorage.removeItem(item.storageKey);
        }
      }
      
      console.log('✅ All sync data cleared');
    } catch (error) {
      console.error('Error clearing sync data:', error);
    }
  }
  
  // Add this method for debugging
  static async debugSyncState(): Promise<void> {
    try {
      console.log('🔍 Debugging sync state...');
      
      const syncStatus = await AsyncStorage.getItem(SYNC_STATUS_KEY);
      console.log('Sync status:', syncStatus ? JSON.parse(syncStatus) : 'No status');
      
      const syncItems = await AsyncStorage.getItem(SYNC_ITEMS_KEY);
      console.log('Sync items:', syncItems ? JSON.parse(syncItems) : 'No items');
      
      console.log('\n--- Individual sync items ---');
      for (const item of SYNC_ITEMS_CONFIG) {
        if (item.storageKey) {
          const itemData = await AsyncStorage.getItem(item.storageKey);
          console.log(`${item.label} (${item.storageKey}):`, 
            itemData ? `Data exists (${itemData.length} chars)` : 'No data');
        }
      }
    } catch (error) {
      console.error('Error debugging sync state:', error);
    }
  }
}
