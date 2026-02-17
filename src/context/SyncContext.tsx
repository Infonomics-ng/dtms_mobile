// context/SyncContext.tsx
import React, { createContext, useState, useContext, ReactNode, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SyncService, SyncResult, SyncStatus, SYNC_ITEMS_CONFIG } from '../services/syncService';

interface SyncContextType {
  isSyncing: boolean;

  lastSyncTime: Date | null;
  syncItems: Array<{ key: string; label: string; status: SyncStatus }>;
  startSync: () => Promise<SyncResult>;
  startFullSync: () => Promise<SyncResult>;
  startItemSync: (key: string, options?: { full?: boolean }) => Promise<{ success: boolean; message?: string }>;
  stopSync: () => void;
  updateSyncItem: (key: string, status: SyncStatus) => void;
  resetSync: () => Promise<void>;
  getSyncProgress: () => { synced: number; total: number; percentage: number };
}

const SyncContext = createContext<SyncContextType | undefined>(undefined);

export const useSync = () => {
  const context = useContext(SyncContext);
  if (!context) {
    throw new Error('useSync must be used within a SyncProvider');
  }
  return context;
};

export const SyncProvider: React.FC<{children: ReactNode}> = ({ children }) => {
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);
  const [syncItems, setSyncItems] = useState<Array<{ key: string; label: string; status: SyncStatus }>>([]);

  // Load initial sync items status
  React.useEffect(() => {
    const loadSyncStatus = async () => {
      const items = await SyncService.getSyncItemsStatus();
      setSyncItems(items);
      
      const { lastSync } = await SyncService.getLastSyncInfo();
      if (lastSync) {
        setLastSyncTime(new Date(lastSync));
      }
    };
    
    loadSyncStatus();
  }, []);

  const updateSyncItem = useCallback((key: string, status: SyncStatus) => {
    setSyncItems(prev => 
      prev.map(item => item.key === key ? { ...item, status } : item)
    );
  }, []);

  const startSync = useCallback(async (): Promise<SyncResult> => {
    if (isSyncing) {
      return {
        success: false,
        message: 'Sync already in progress',
        timestamp: new Date(),
        itemsSynced: 0,
        totalItems: syncItems.length
      };
    }
    
    setIsSyncing(true);
    
    try {
      // Reset all items to PENDING first
      setSyncItems(prev => 
        prev.map(item => ({ ...item, status: "PENDING" }))
      );
      
      // Perform sync using service
      const result = await SyncService.syncAll();
      
      // Update local state with latest status from service
      const updatedItems = await SyncService.getSyncItemsStatus();
      setSyncItems(updatedItems);
      
      if (result.success) {
        setLastSyncTime(new Date());
      }
      
      return result;
    } catch (error) {
      console.error('Sync failed:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Sync failed',
        timestamp: new Date(),
        itemsSynced: 0,
        totalItems: syncItems.length
      };
    } finally {
      setIsSyncing(false);
    }
  }, [isSyncing, syncItems.length]);

  const startFullSync = useCallback(async (): Promise<SyncResult> => {
    if (isSyncing) {
      return {
        success: false,
        message: 'Sync already in progress',
        timestamp: new Date(),
        itemsSynced: 0,
        totalItems: syncItems.length
      };
    }

    setIsSyncing(true);

    try {
      setSyncItems(prev =>
        prev.map(item => ({ ...item, status: "PENDING" }))
      );

      const result = await SyncService.syncAll({ full: true });

      const updatedItems = await SyncService.getSyncItemsStatus();
      setSyncItems(updatedItems);

      if (result.success) {
        setLastSyncTime(new Date());
      }

      return result;
    } catch (error) {
      console.error('Full sync failed:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Full sync failed',
        timestamp: new Date(),
        itemsSynced: 0,
        totalItems: syncItems.length
      };
    } finally {
      setIsSyncing(false);
    }
  }, [isSyncing, syncItems.length]);

  const startItemSync = useCallback(async (key: string, options?: { full?: boolean }) => {
    if (isSyncing) {
      return { success: false, message: 'Sync already in progress' };
    }

    const item = SYNC_ITEMS_CONFIG.find(entry => entry.key === key);
    if (!item) {
      return { success: false, message: 'Unknown sync item' };
    }

    setIsSyncing(true);
    setSyncItems(prev =>
      prev.map(row => row.key === key ? { ...row, status: "DOWNLOADING" } : row)
    );

    try {
      const result = await SyncService.syncItem(item, { full: options?.full });
      await SyncService.updateSyncItemStatus(key, result.success ? "DOWNLOADED" : "FAILED");
      const updatedItems = await SyncService.getSyncItemsStatus();
      setSyncItems(updatedItems);
      if (result.success) {
        setLastSyncTime(new Date());
      }
      return { success: result.success, message: result.error };
    } catch (error) {
      console.error('Item sync failed:', error);
      await SyncService.updateSyncItemStatus(key, "FAILED");
      const updatedItems = await SyncService.getSyncItemsStatus();
      setSyncItems(updatedItems);
      return { success: false, message: error instanceof Error ? error.message : 'Item sync failed' };
    } finally {
      setIsSyncing(false);
    }
  }, [isSyncing]);

  const stopSync = useCallback(() => {
    setIsSyncing(false);
  }, []);

  const resetSync = useCallback(async () => {
    await SyncService.resetSyncStatus();
    const items = await SyncService.getSyncItemsStatus();
    setSyncItems(items);
    setLastSyncTime(null);
  }, []);

  const getSyncProgress = useCallback(() => {
    const total = syncItems.length;
    const synced = syncItems.filter(item => 
      item.status === "DOWNLOADED" || item.status === "FAILED"
    ).length;
    const percentage = total > 0 ? Math.round((synced / total) * 100) : 0;
    
    return { synced, total, percentage };
  }, [syncItems]);

  return (
    <SyncContext.Provider value={{ 
      isSyncing, 
      lastSyncTime, 
      syncItems,
      startSync, 
      startFullSync,
      startItemSync,
      stopSync, 
      updateSyncItem,
      resetSync,
      getSyncProgress
    }}>
      {children}
    </SyncContext.Provider>
  );
};
