import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  StatusBar,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAppTheme } from '../../context/ThemeProvider';
import { useAuth } from "../../context/AuthContext";
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSync } from '../../context/SyncContext'; // Adjust path as needed
import { useAppSettings } from '../../context/SettingsProvider';
import SelectionModal from '../../components/modals/SelectionModal';
import { typeScale } from "../../styles/typeScale";
import PerformanceInsights from "../../components/home/PerformanceInsights";
import { SummaryCard, RecentSalesCard } from "../../components/home/ActionableInsights";
import HomeHeader from "../../components/home/HomeHeader";
import QuickActionsGrid from "../../components/home/QuickActionsGrid";
import TipsSection from "../../components/home/TipsSection";
import StoreInfoCard from "../../components/home/StoreInfoCard";
import NotificationsSheet from "../../components/home/NotificationsSheet";
import { useHomeData } from "../../hooks/home/useHomeData";
import { usePerformanceInsights } from "../../hooks/home/usePerformanceInsights";
import { markReportsRefreshNeededAll } from "../../services/reportApi";

const { width } = Dimensions.get('window');

// Create a type for our routes
type RootRoute = 'SalesFlow';
type RootRouteExt = RootRoute | 'CustomerScreen' | 'ProductPriceScreen' | 'InventoryScreen';

const getGreetingText = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning,";
  if (hour < 18) return "Good afternoon,";
  return "Good evening,";
};

const getUserFirstName = (user: any) => {
  const raw =
    user?.name ??
    user?.firstName ??
    user?.firstname ??
    user?.first_name ??
    user?.given_name ??
    user?.givenName ??
    user?.fullName ??
    user?.fullname ??
    user?.username ??
    user?.email ??
    "";
  const value = String(raw || "").trim();
  if (!value) return "";
  if (value.includes("@")) return value.split("@")[0];
  return value.split(/\s+/)[0];
};

const getInitials = (name: string) => {
  const value = String(name || "").trim();
  if (!value) return "S";
  return value[0].toUpperCase();
};

const formatNameWord = (name: string) => {
  const value = String(name || "").trim();
  if (!value) return "Sales Agent";
  const lower = value.toLowerCase();
  return lower[0].toUpperCase() + lower.slice(1);
};

const HomeScreen = () => {
  const navigation = useNavigation();
  const route = useRoute<any>();
  const { theme } = useAppTheme();
  const c = theme.colors;
  const { user } = useAuth() as any;
  const { defaultStore, availableStores, setDefaultStore } = useAppSettings();
  const [storePickerOpen, setStorePickerOpen] = React.useState(false);
  const round0 = useCallback((value: number) => Math.round(Number(value || 0)), []);
  const [notifOpen, setNotifOpen] = React.useState(false);
  const [notifTab, setNotifTab] = React.useState<"pending" | "info">("pending");
  const {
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
  } = useHomeData(defaultStore, {
    forceRefresh: !!route?.params?.refreshHome,
    onForceRefreshHandled: () => {
      if ((navigation as any).setParams) {
        (navigation as any).setParams({ refreshHome: false });
      }
    },
  });

  const { isSyncing } = useSync();
  const quickActions = [
    { 
      id: 1, 
      title: 'New Sale', 
      icon: 'shopping-cart' as const, 
      color: c.accentTextStrong, 
      route: 'SalesFlow' as RootRouteExt,
      type: 'root' as const 
    },
    { 
      id: 2, 
      title: 'Product Price', 
      icon: 'package' as const, 
      color: c.success, 
      route: 'ProductPriceScreen' as RootRouteExt,
      type: 'root' as const 
    },
    { 
      id: 3, 
      title: 'Inventory', 
      icon: 'layers' as const, 
      color: c.info, 
      route: 'InventoryScreen' as RootRouteExt,
      type: 'root' as const 
    },
    { 
      id: 4, 
      title: 'Customers', 
      icon: 'users' as const, 
      color: c.warning, 
      route: 'CustomerScreen' as RootRouteExt,
      type: 'root' as const 
    },
  ];  
  const handleQuickAction = (action: typeof quickActions[0]) => {
    if (action.type === 'root') {
      // Handle root navigation (SalesFlow)
      (navigation as any).navigate(action.route);
    } else {
      // Handle tab navigation
      // We're already in the MainTabs, so we can navigate between tabs
      (navigation as any).navigate(action.route);
    }
  };

  const handleSeeAllSales = () => {
    (navigation as any).navigate('Reports');
  };

  const handleProfilePress = () => {
    (navigation as any).navigate('Settings');
  };

  const handleQuickAddTopItem = (item: any) => {
    const sku = item?.itemcd || item?.sku || item?.id;
    if (!sku) return;
    (navigation as any).navigate('SalesFlow', {
      screen: 'SalesScreen',
      params: { prefillSku: String(sku) },
    });
  };

  const handleRecentSalePress = (sale: any) => {
    if (!sale?.customercd) return;
    (navigation as any).navigate('SalesFlow', {
      screen: 'SalesScreen',
      params: {
        prefillCustomer: {
          customercd: String(sale.customercd),
          customername: String(sale.customername || ""),
        },
      },
    });
  };

  const {
    chartInnerWidth,
    miniChartWidth,
    dailyTrend,
    monthDaily,
    ytdTrend,
    currentDay,
    todaySales,
    sameTimeLastWeekSales,
    bestDayInMonth,
    wtdSales,
    lastWeekSales,
    mtdSales,
    ytdSales,
    dayVsYesterday,
    dayVsLastWeek,
    wtdVsLastWeek,
    mtdVsLastMonth,
    ytdVsLastYear,
    refreshPerformance,
  } = usePerformanceInsights();

  const handleHomeRefresh = useCallback(async () => {
    await Promise.all([refreshHomeData(), refreshTipsAndNotifications(), refreshPerformance()]);
    await markReportsRefreshNeededAll();
  }, [refreshHomeData, refreshTipsAndNotifications, refreshPerformance]);

  const greetingText = getGreetingText();
  const userFirstName = getUserFirstName(user);
  const profileInitials = getInitials(userFirstName || "Sales Agent");
  const displayName = formatNameWord(userFirstName || "Sales Agent");

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar barStyle="dark-content" backgroundColor={c.surface} />

      <SelectionModal
        visible={storePickerOpen}
        title="Select Shop"
        items={(availableStores || []).map((s) => ({
          label: s.storeName,
          value: `${s.storecd}|${s.locationcd || ""}`,
          subtitle: s.locationName ? `${s.locationName} (${s.locationcd})` : undefined,
        }))}
        searchable
        emptyMessage="No shops available"
        onClose={() => setStorePickerOpen(false)}
        onSelect={(item) => {
          const [storecd, locationcd] = item.value.split("|");
          const store = (availableStores || []).find(
            (s) => s.storecd === storecd && `${s.locationcd || ""}` === locationcd
          );
          if (store) {
            setDefaultStore(store);
          }
          setStorePickerOpen(false);
        }}
      />
      
      <HomeHeader
        colors={c}
        styles={styles}
        isSyncing={isSyncing}
        defaultStore={defaultStore}
        greetingText={greetingText}
        displayName={displayName}
        profileInitials={profileInitials}
        onOpenStorePicker={() => setStorePickerOpen(true)}
        onOpenNotifications={async () => {
          await refreshTipsAndNotifications();
          const hasPending = pendingItems.length > 0;
          const hasUnreadInfo = notifications.some((n) => Number(n.unread) === 1);
          if (hasPending) {
            setNotifTab("pending");
          } else if (hasUnreadInfo) {
            setNotifTab("info");
          } else {
            setNotifTab("pending");
          }
          setNotifOpen(true);
        }}
        pendingCount={pendingCount}
        unreadCount={unreadCount}
        onProfilePress={handleProfilePress}
      />

      <ScrollView 
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <SummaryCard
          colors={c}
          styles={styles}
          summary={summary}
          summaryMeta={summaryMeta}
          refreshing={refreshing}
          onRefresh={handleHomeRefresh}
          onSeeAll={handleSeeAllSales}
          round0={round0}
          onTopItemPress={handleQuickAddTopItem}
        />

        <QuickActionsGrid
          colors={c}
          styles={styles}
          quickActions={quickActions}
          onPress={handleQuickAction}
        />

        <PerformanceInsights
          colors={c}
          styles={styles}
          dailyTrend={dailyTrend}
          monthDaily={monthDaily}
          currentDay={currentDay}
          ytdTrend={ytdTrend}
          todaySales={todaySales}
          sameTimeLastWeekSales={sameTimeLastWeekSales}
          bestDayInMonth={bestDayInMonth}
          wtdSales={wtdSales}
          lastWeekSales={lastWeekSales}
          mtdSales={mtdSales}
          ytdSales={ytdSales}
          dayVsYesterday={dayVsYesterday}
          dayVsLastWeek={dayVsLastWeek}
          wtdVsLastWeek={wtdVsLastWeek}
          mtdVsLastMonth={mtdVsLastMonth}
          ytdVsLastYear={ytdVsLastYear}
          round0={round0}
          chartInnerWidth={chartInnerWidth}
          miniChartWidth={miniChartWidth}
        />

        <RecentSalesCard
          colors={c}
          styles={styles}
          recentSales={recentSales}
          recentMeta={recentMeta}
          onSeeAll={handleSeeAllSales}
          onRecentSalePress={handleRecentSalePress}
          round0={round0}
        />

        <TipsSection
          colors={c}
          styles={styles}
          tips={tips}
          tipsMeta={tipsMeta}
          onSeeAll={() => (navigation as any).navigate("TipsScreen")}
        />

        <StoreInfoCard
          colors={c}
          styles={styles}
          store={defaultStore}
          onChangeStore={() => setStorePickerOpen(true)}
        />

        {/* Footer Spacer */}
        <View style={{ height: 80 }} />
      </ScrollView>
      <NotificationsSheet
        colors={c}
        styles={styles}
        visible={notifOpen}
        onClose={() => setNotifOpen(false)}
        notifTab={notifTab}
        setNotifTab={setNotifTab}
        pendingItems={pendingItems}
        pendingMeta={pendingMeta}
        notifications={notifications}
        notifMeta={notifMeta}
        pendingCount={pendingCount}
        unreadCount={unreadCount}
        markAllRead={markAllRead}
        markOneRead={markOneRead}
      />

      
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flex: 1,
  },
  syncBadge: {
  position: 'absolute',
  top: 4,
  right: 4,
  width: 8,
  height: 8,
  borderRadius: 4,
  borderWidth: 1,
},
  greeting: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: '600',
    marginBottom: 2,
  },
  userName: {
    fontSize: typeScale.title.fontSize,
    fontWeight: '900',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  storePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    maxWidth: 180,
  },
  storePillText: {
    fontSize: typeScale.captionSm.fontSize,
    fontWeight: '700',
    maxWidth: 120,
  },
  notificationButton: {
    position: 'relative',
    padding: 8,
  },
  notificationBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationBadgeText: {
    fontSize: typeScale.nano.fontSize,
    fontWeight: '900',
    color: '#fff',
  },
  profileButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInitial: {
    fontSize: typeScale.body.fontSize,
    fontWeight: '900',
  },
  statsCard: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  summaryActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  summarySeeAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconButton: {
    padding: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  statsTitle: {
    fontSize: typeScale.titleSm.fontSize,
    fontWeight: '900',
  },
  statsMeta: {
    fontSize: typeScale.caption.fontSize,
    marginTop: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiCard: {
    width: (width - 56) / 2,
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    gap: 6,
  },
  kpiLabel: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: '700',
  },
  kpiValue: {
    fontSize: typeScale.titleSm.fontSize,
    fontWeight: '900',
  },
  kpiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  deltaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  deltaText: {
    fontSize: typeScale.captionSm.fontSize,
    fontWeight: '800',
  },
  kpiSubtle: {
    fontSize: typeScale.captionSm.fontSize,
    fontWeight: '600',
  },
  kpiFootnote: {
    fontSize: typeScale.captionSm.fontSize,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: typeScale.headline.fontSize,
    fontWeight: '900',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: '600',
  },
  statDivider: {
    width: 1,
    height: 40,
  },
  topProduct: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: 'stretch',
    width: '100%',
    maxWidth: '100%',
    overflow: 'hidden',
  },
  topProductText: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: '700',
    flexShrink: 1,
    flexGrow: 1,
    minWidth: 0,
    marginRight: 8,
  },
  topProductRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
  },
  topProductQty: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: '800',
    marginLeft: 12,
    flexShrink: 0,
  },
  topItems: {
    gap: 8,
    width: "100%",
  },
  scrollContent: {
    paddingBottom: 16,
  },
  section: {
    marginHorizontal: 16,
    marginBottom: 18,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: typeScale.title.fontSize,
    fontWeight: '900',
  },
  trendCard: {
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  trendTitle: {
    fontSize: typeScale.titleSm.fontSize,
    fontWeight: '900',
  },
  trendMeta: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: '600',
  },
  trendRow: {
    marginTop: 8,
    flexDirection: 'row',
    gap: 12,
  },
  trendMiniCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 8,
    overflow: 'hidden',
  },
  trendMiniTitle: {
    fontSize: typeScale.bodySm.fontSize,
    fontWeight: '800',
  },
  recentMeta: {
    fontSize: typeScale.caption.fontSize,
    marginBottom: 8,
  },
  seeAllText: {
    fontSize: typeScale.body.fontSize,
    fontWeight: '700',
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  quickActionCard: {
    width: (width - 56) / 2, // 2 cards per row with padding
    aspectRatio: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionTitle: {
    color: '#FFFFFF',
    fontSize: typeScale.bodyLg.fontSize,
    fontWeight: '700',
    marginTop: 12,
    textAlign: 'center',
  },
  recentSalesCard: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  saleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  saleInfo: {
    flex: 1,
  },
  customerName: {
    fontSize: typeScale.body.fontSize,
    fontWeight: '700',
    marginBottom: 4,
  },
  saleTime: {
    fontSize: typeScale.caption.fontSize,
  },
  saleRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  saleAmount: {
    fontSize: typeScale.bodyLg.fontSize,
    fontWeight: '900',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusText: {
    fontSize: typeScale.tiny.fontSize,
    fontWeight: '900',
  },
  tipsCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 16,
    borderRadius: 12,
  },
  tipText: {
    flex: 1,
    fontSize: typeScale.bodySm.fontSize,
  },
  tipTitle: {
    fontSize: typeScale.body.fontSize,
    fontWeight: '800',
    marginBottom: 4,
  },
  storeCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
  },
  storeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  storeName: {
    fontSize: typeScale.titleSm.fontSize,
    fontWeight: '700',
    flex: 1,
  },
  storeCode: {
    fontSize: typeScale.caption.fontSize,
    marginBottom: 4,
  },
  storeAddress: {
    fontSize: typeScale.caption.fontSize,
    marginBottom: 16,
  },
  changeStoreButton: {
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  changeStoreText: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  notifSheet: {
    marginTop: 'auto',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 24,
  },
  notifHeader: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  notifTabs: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  markAllButton: {
    alignSelf: 'flex-end',
    marginRight: 16,
    marginTop: 6,
    marginBottom: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  markAllText: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: '800',
  },
  notifTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
  },
  notifTabText: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: '800',
  },
  notifItem: {
    marginHorizontal: 16,
    marginTop: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  notifTitle: {
    fontSize: typeScale.body.fontSize,
    fontWeight: '800',
    marginBottom: 4,
  },
  notifBody: {
    fontSize: typeScale.bodySm.fontSize,
  },
  notifTime: {
    fontSize: typeScale.caption.fontSize,
  },
  notifRight: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  emptyState: {
    textAlign: 'center',
    paddingVertical: 16,
    fontSize: typeScale.bodySm.fontSize,
  },
});

export default HomeScreen;
