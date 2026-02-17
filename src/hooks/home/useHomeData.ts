import { useCallback, useEffect, useMemo, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import {
  fetchHomeSummary,
  fetchRecentSales,
  getCachedHomeSummary,
  getCachedRecentSales,
  setCachedHomeSummary,
  setCachedRecentSales,
  shouldRefreshHomeOnce,
  clearHomeRefreshFlag,
} from "../../services/homeApi";
import {
  fetchNotifications,
  fetchPending,
  fetchTips,
  getCachedNotifications,
  getCachedPending,
  getCachedTips,
  markNotificationsRead,
  setCachedNotifications,
  setCachedPending,
  setCachedTips,
} from "../../services/notificationApi";

type UseHomeDataOptions = {
  forceRefresh?: boolean;
  onForceRefreshHandled?: () => void;
};

export const useHomeData = (defaultStore: any, options: UseHomeDataOptions = {}) => {
  const [summary, setSummary] = useState<any>(null);
  const [summaryMeta, setSummaryMeta] = useState<{ asOf?: string; isEmpty?: boolean }>({});
  const [recentSales, setRecentSales] = useState<any[]>([]);
  const [recentMeta, setRecentMeta] = useState<{ asOf?: string; isEmpty?: boolean }>({});
  const [refreshing, setRefreshing] = useState(false);
  const [tips, setTips] = useState<any[]>([]);
  const [tipsMeta, setTipsMeta] = useState<{ asOf?: string }>({});
  const [pendingItems, setPendingItems] = useState<any[]>([]);
  const [pendingMeta, setPendingMeta] = useState<{ asOf?: string }>({});
  const [notifications, setNotifications] = useState<any[]>([]);
  const [notifMeta, setNotifMeta] = useState<{ asOf?: string }>({});
  const [hasHomeCache, setHasHomeCache] = useState<boolean | null>(null);
  const todayDate = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const loadCached = useCallback(async () => {
    if (!defaultStore?.storecd || !defaultStore?.locationcd) return;
    let foundCache = false;
    const cachedSummary = await getCachedHomeSummary(defaultStore.storecd, defaultStore.locationcd, todayDate);
    if (cachedSummary?.data) {
      setSummary(cachedSummary.data);
      setSummaryMeta({ asOf: cachedSummary.asOf, isEmpty: !!cachedSummary.isEmptyToday });
      foundCache = true;
    }
    const cachedRecent = await getCachedRecentSales(defaultStore.storecd, defaultStore.locationcd);
    if (cachedRecent?.data) {
      setRecentSales(cachedRecent.data);
      setRecentMeta({ asOf: cachedRecent.asOf, isEmpty: !!cachedRecent.isEmptyToday });
      foundCache = true;
    }
    const cachedTips = await getCachedTips();
    if (cachedTips?.data) {
      setTips(cachedTips.data);
      setTipsMeta({ asOf: cachedTips.asOf });
    }
    const cachedPending = await getCachedPending();
    if (cachedPending?.data) {
      setPendingItems(cachedPending.data);
      setPendingMeta({ asOf: cachedPending.asOf });
    }
    const cachedNotifs = await getCachedNotifications();
    if (cachedNotifs?.data) {
      setNotifications(cachedNotifs.data);
      setNotifMeta({ asOf: cachedNotifs.asOf });
    }
    setHasHomeCache(foundCache);
  }, [defaultStore?.storecd, defaultStore?.locationcd, todayDate]);

  const refreshTipsAndNotifications = useCallback(async () => {
    if (!defaultStore?.storecd || !defaultStore?.locationcd) return;
    const shopcd = defaultStore.storecd;
    const locationcd = defaultStore.locationcd;
    const [tipsRes, pendingRes, notifRes] = await Promise.all([
      fetchTips({ shopcd, locationcd }),
      fetchPending({ shopcd, locationcd }),
      fetchNotifications({ shopcd, locationcd }),
    ]);
    const tipsTime = tipsRes?.serverTime || new Date().toISOString();
    const tipsData = Array.isArray(tipsRes?.data) ? tipsRes.data : [];
    setTips(tipsData);
    setTipsMeta({ asOf: tipsTime });
    await setCachedTips({ asOf: tipsTime, data: tipsData });

    const pendingTime = pendingRes?.serverTime || new Date().toISOString();
    const pendingData = Array.isArray(pendingRes?.data) ? pendingRes.data : [];
    setPendingItems(pendingData);
    setPendingMeta({ asOf: pendingTime });
    await setCachedPending({ asOf: pendingTime, data: pendingData });

    const notifTime = notifRes?.serverTime || new Date().toISOString();
    const notifData = Array.isArray(notifRes?.data) ? notifRes.data : [];
    setNotifications(notifData);
    setNotifMeta({ asOf: notifTime });
    await setCachedNotifications({ asOf: notifTime, data: notifData });
  }, [defaultStore?.storecd, defaultStore?.locationcd]);

  const refreshHomeData = useCallback(async () => {
    if (!defaultStore?.storecd || !defaultStore?.locationcd) return;
    if (refreshing) return;
    console.log("[HomeRefresh] start", {
      shopcd: defaultStore.storecd,
      locationcd: defaultStore.locationcd,
      refreshing,
    });
    setRefreshing(true);
    try {
      const summaryRes = await fetchHomeSummary(defaultStore.storecd, defaultStore.locationcd, todayDate);
      console.log("[HomeRefresh] summary", {
        salesCount: summaryRes?.data?.salesCount ?? null,
        serverTime: summaryRes?.serverTime ?? null,
      });
      const summaryData = summaryRes?.data || null;
      const serverTime = summaryRes?.serverTime || new Date().toISOString();
      if (summaryData && summaryData.salesCount > 0) {
        setSummary(summaryData);
        setSummaryMeta({ asOf: serverTime, isEmpty: false });
        setHasHomeCache(true);
        await setCachedHomeSummary(defaultStore.storecd, defaultStore.locationcd, todayDate, {
          forDate: todayDate,
          asOf: serverTime,
          isEmptyToday: false,
          data: summaryData,
        });
      } else {
        setSummaryMeta({ asOf: serverTime, isEmpty: true });
        const existing = await getCachedHomeSummary(defaultStore.storecd, defaultStore.locationcd, todayDate);
        const mergedSummary = {
          ...(existing?.data || {}),
          averageSale: summaryData?.averageSale ?? existing?.data?.averageSale ?? 0,
        };
        if (existing?.data) {
          setSummary(mergedSummary);
          setHasHomeCache(true);
        }
        await setCachedHomeSummary(defaultStore.storecd, defaultStore.locationcd, todayDate, {
          forDate: todayDate,
          asOf: serverTime,
          isEmptyToday: true,
          data: existing?.data ? mergedSummary : summaryData,
        });
      }

      const recentRes = await fetchRecentSales(defaultStore.storecd, defaultStore.locationcd, 10);
      console.log("[HomeRefresh] recent", {
        count: Array.isArray(recentRes?.data) ? recentRes.data.length : null,
        serverTime: recentRes?.serverTime ?? null,
      });
      const recentData = Array.isArray(recentRes?.data) ? recentRes.data : [];
      const recentTime = recentRes?.serverTime || new Date().toISOString();
      if (recentData.length > 0) {
        setRecentSales(recentData);
        setRecentMeta({ asOf: recentTime, isEmpty: false });
        setHasHomeCache(true);
        await setCachedRecentSales(defaultStore.storecd, defaultStore.locationcd, {
          asOf: recentTime,
          isEmptyToday: false,
          data: recentData,
        });
      } else {
        setRecentMeta({ asOf: recentTime, isEmpty: true });
        const existingRecent = await getCachedRecentSales(defaultStore.storecd, defaultStore.locationcd);
        if (existingRecent?.data?.length) {
          setRecentSales(existingRecent.data);
          setHasHomeCache(true);
        }
        await setCachedRecentSales(defaultStore.storecd, defaultStore.locationcd, {
          asOf: recentTime,
          isEmptyToday: true,
          data: existingRecent?.data || [],
        });
      }
    } finally {
      console.log("[HomeRefresh] done");
      setRefreshing(false);
    }
  }, [defaultStore?.storecd, defaultStore?.locationcd, refreshing, todayDate]);

  useEffect(() => {
    loadCached();
  }, [loadCached]);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      (async () => {
        if (!isActive) return;
        if (options.forceRefresh) {
          console.log("[HomeRefresh] forced refresh from navigation");
          await refreshHomeData();
          await refreshTipsAndNotifications();
          await clearHomeRefreshFlag();
          options.onForceRefreshHandled?.();
          return;
        }
        const shouldRefresh = await shouldRefreshHomeOnce();
        console.log("[HomeRefresh] focus", { shouldRefresh, hasHomeCache });

        if (shouldRefresh) {
          console.log("[HomeRefresh] running after sale flag");
          await refreshHomeData();
          await refreshTipsAndNotifications();
          await clearHomeRefreshFlag();
          return;
        }

        if (hasHomeCache === false) {
          console.log("[HomeRefresh] no cached home data, running initial refresh");
          await refreshHomeData();
          await refreshTipsAndNotifications();
          return;
        }
      })();
      return () => {
        isActive = false;
      };
    }, [
      refreshHomeData,
      refreshTipsAndNotifications,
      hasHomeCache,
      options.forceRefresh,
      options.onForceRefreshHandled,
    ])
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => Number(n.unread) === 1).length,
    [notifications]
  );
  const pendingCount = pendingItems.length;

  const markAllRead = useCallback(async () => {
    const unreadIds = notifications
      .filter((item) => Number(item.unread) === 1)
      .map((item) => item.id);
    if (unreadIds.length === 0) return;
    await markNotificationsRead(unreadIds);
    setNotifications((prev) => prev.map((row) => ({ ...row, unread: 0 })));
  }, [notifications]);

  const markOneRead = useCallback(async (id: any) => {
    await markNotificationsRead([id]);
    setNotifications((prev) => prev.map((row) => (row.id === id ? { ...row, unread: 0 } : row)));
  }, []);

  return {
    summary,
    summaryMeta,
    recentSales,
    recentMeta,
    tips,
    tipsMeta,
    pendingItems,
    pendingMeta,
    notifications,
    notifMeta,
    refreshing,
    refreshHomeData,
    refreshTipsAndNotifications,
    unreadCount,
    pendingCount,
    markAllRead,
    markOneRead,
  };
};
