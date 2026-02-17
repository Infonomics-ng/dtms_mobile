import React, { useCallback, useEffect, useMemo, useState } from "react";
import { View, Text, Pressable, FlatList, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppTheme } from "../../context/ThemeProvider";
import { typeScale } from "../../styles/typeScale";
import SearchHeaderBar from "../../components/common/SearchHeaderBar";
import FilterStatusBar from "../sales/components/product/FilterStatusBar";
import FilterModal from "../sales/components/product/FilterModal";
import { getLocalProductsPaged, upsertProducts } from "../../utils/sync/productStorage";
import { refreshInventoryItem } from "../../services/inventoryApi";
import { getLocalInventory, upsertInventoryItem } from "../../utils/sync/inventoryStorage";
import { useAppSettings } from "../../context/SettingsProvider";
import { searchProducts } from "../../services/productApi";
import { SyncService, SYNC_ITEMS_CONFIG } from "../../services/syncService";
import { showMessage } from "../../services/messageService";

export default function ProductPriceScreen({ navigation }: any) {
  const { theme } = useAppTheme();
  const c = theme.colors;
  const { defaultStore } = useAppSettings();
  const [products, setProducts] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [serverResults, setServerResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [serverLoading, setServerLoading] = useState(false);
  const [inventoryMap, setInventoryMap] = useState<Record<string, number>>({});
  const [rowRefreshing, setRowRefreshing] = useState<Record<string, boolean>>({});
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [activeFilters, setActiveFilters] = useState({
    serialized: "all",
    priceRange: "all",
    inStockOnly: true,
  });

  const PAGE_SIZE = 50;

  const loadLocal = async (reset = false) => {
    const nextPage = reset ? 0 : page;
    const local = await getLocalProductsPaged(PAGE_SIZE, nextPage * PAGE_SIZE, search);
    setProducts((prev) => (reset ? local : [...prev, ...local]));
    setHasMore(local.length === PAGE_SIZE);
    setPage(nextPage + 1);
  };

  useEffect(() => {
    loadLocal(true);
  }, []);

  useEffect(() => {
    (async () => {
      if (!defaultStore?.storecd || !defaultStore?.locationcd) return;
      const rows = await getLocalInventory(defaultStore.storecd, defaultStore.locationcd);
      const map: Record<string, number> = {};
      rows.forEach((r) => {
        map[r.itemcd] = Number(r.onhandqty || 0);
      });
      setInventoryMap(map);
    })();
  }, [defaultStore?.storecd, defaultStore?.locationcd]);

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(0);
      loadLocal(true);
    }, 250);
    return () => clearTimeout(t);
  }, [search]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const key = p.sku || p.cd;
      const qty = Number(inventoryMap[key] || 0);

      if (activeFilters.inStockOnly && qty <= 0) return false;

      if (activeFilters.serialized !== "all") {
        const isSerialized = !!p.isSerialize || Number(p.isSerialize) === 1;
        if (activeFilters.serialized === "serialized" && !isSerialized) return false;
        if (activeFilters.serialized === "non-serialized" && isSerialized) return false;
        if (activeFilters.serialized === "airtime" && !(p.isAirtime || p.isSerialize)) return false;
      }

      if (activeFilters.priceRange !== "all") {
        const price = Number(p.price || 0);
        switch (activeFilters.priceRange) {
          case "under-1000":
            if (price >= 1000) return false;
            break;
          case "1000-5000":
            if (price < 1000 || price > 5000) return false;
            break;
          case "5000-10000":
            if (price < 5000 || price > 10000) return false;
            break;
          case "over-10000":
            if (price <= 10000) return false;
            break;
        }
      }

      return true;
    });
  }, [products, inventoryMap, activeFilters]);

  const filteredServerResults = useMemo(() => {
    return serverResults.filter((p) => {
      const key = p.sku || p.cd;
      const qty = Number(inventoryMap[key] || 0);

      if (activeFilters.inStockOnly && qty <= 0) return false;

      if (activeFilters.serialized !== "all") {
        const isSerialized = !!p.isSerialize || Number(p.isSerialize) === 1;
        if (activeFilters.serialized === "serialized" && !isSerialized) return false;
        if (activeFilters.serialized === "non-serialized" && isSerialized) return false;
        if (activeFilters.serialized === "airtime" && !(p.isAirtime || p.isSerialize)) return false;
      }

      if (activeFilters.priceRange !== "all") {
        const price = Number(p.price || 0);
        switch (activeFilters.priceRange) {
          case "under-1000":
            if (price >= 1000) return false;
            break;
          case "1000-5000":
            if (price < 1000 || price > 5000) return false;
            break;
          case "5000-10000":
            if (price < 5000 || price > 10000) return false;
            break;
          case "over-10000":
            if (price <= 10000) return false;
            break;
        }
      }

      return true;
    });
  }, [serverResults, inventoryMap, activeFilters]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (activeFilters.serialized !== "all") count += 1;
    if (activeFilters.priceRange !== "all") count += 1;
    if (activeFilters.inStockOnly) count += 1;
    if (search.trim()) count += 1;
    return count;
  }, [activeFilters, search]);

  const productItem = SYNC_ITEMS_CONFIG.find((i) => i.key === "product");

  const handleSync = async (full: boolean) => {
    if (!productItem) return;
    setLoading(true);
    try {
      await SyncService.syncItem(productItem, { full });
      await loadLocal(true);
    } catch (error) {
      showMessage({ title: "Sync Failed", message: error instanceof Error ? error.message : "Unable to sync products" });
    } finally {
      setLoading(false);
    }
  };

  const handleServerSearch = async () => {
    const term = search.trim();
    if (!term) return;
    setServerLoading(true);
    try {
      const results = await searchProducts(term, 50);
      setServerResults(Array.isArray(results) ? results : []);
    } catch (error) {
      showMessage({ title: "Search Failed", message: error instanceof Error ? error.message : "Unable to search products" });
    } finally {
      setServerLoading(false);
    }
  };

  const handleRowRefresh = useCallback(
    async (item: any) => {
      const key = item?.sku || item?.cd;
      if (!key) return;
      if (!defaultStore?.storecd || !defaultStore?.locationcd) {
        showMessage({ title: "No Shop", message: "Please select a shop/location before refreshing item." });
        return;
      }
      if (rowRefreshing[key]) return;
      setRowRefreshing((prev) => ({ ...prev, [key]: true }));
      try {
        const invResults = await refreshInventoryItem(
          defaultStore.storecd,
          defaultStore.locationcd,
          key
        );
        if (Array.isArray(invResults) && invResults.length > 0) {
          await Promise.all(
            invResults.map((row) =>
              upsertInventoryItem({
                shopcd: row.shopcd,
                locationcd: row.locationcd,
                itemcd: row.itemcd,
                onhandqty: row.onhandqty,
                isserialize: row.isserialize,
                isairtime: row.isairtime,
              })
            )
          );
          const rows = await getLocalInventory(defaultStore.storecd, defaultStore.locationcd);
          const map: Record<string, number> = {};
          rows.forEach((r) => {
            map[r.itemcd] = Number(r.onhandqty || 0);
          });
          setInventoryMap(map);
        } else {
          await upsertInventoryItem({
            shopcd: defaultStore.storecd,
            locationcd: defaultStore.locationcd,
            itemcd: key,
            onhandqty: 0,
            isserialize: item.isSerialize || 0,
            isairtime: item.isAirtime || 0,
          });
          const rows = await getLocalInventory(defaultStore.storecd, defaultStore.locationcd);
          const map: Record<string, number> = {};
          rows.forEach((r) => {
            map[r.itemcd] = Number(r.onhandqty || 0);
          });
          setInventoryMap(map);
        }

        const priceResults = await searchProducts(key, 5);
        if (Array.isArray(priceResults) && priceResults.length > 0) {
          await upsertProducts(priceResults);
          setServerResults((prev) =>
            prev.map((p) => {
              const match = priceResults.find((r) => r.cd === p.cd);
              return match ? { ...p, ...match } : p;
            })
          );
          setPage(0);
          await loadLocal(true);
        }
      } catch (error) {
        showMessage({ title: "Refresh Failed", message: error instanceof Error ? error.message : "Unable to refresh item" });
      } finally {
        setRowRefreshing((prev) => ({ ...prev, [key]: false }));
      }
    },
    [defaultStore?.storecd, defaultStore?.locationcd, loadLocal, rowRefreshing, setInventoryMap]
  );

  const renderItem = ({ item }: { item: any }) => (
    <View style={[styles.row, { borderBottomColor: c.border }]}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.name, { color: c.text }]} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={[styles.code, { color: c.muted }]} numberOfLines={1}>
          {item.sku || item.cd}
        </Text>
        {defaultStore?.storecd && defaultStore?.locationcd && (
          <Text style={[styles.code, { color: c.muted }]} numberOfLines={1}>
            Stock: {inventoryMap[item.sku || item.cd] ?? "-"}
          </Text>
        )}
      </View>
      <View style={styles.rowRight}>
        <Text style={[styles.price, { color: c.accentTextStrong }]}>
          {Number(item.price || 0).toLocaleString()}
        </Text>
        <Pressable
          onPress={() => handleRowRefresh(item)}
          hitSlop={6}
          style={styles.rowRefreshBtn}
        >
          <Feather
            name="refresh-cw"
            size={14}
            color={rowRefreshing[item.sku || item.cd] ? c.muted : c.accent}
          />
        </Pressable>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={[styles.header, { borderBottomColor: c.border }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Feather name="chevron-left" size={22} color={c.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: c.text }]}>Product Prices</Text>
        <View style={styles.headerActions}>
          <Pressable onPress={() => handleSync(false)} style={styles.iconWithLabel}>
            <Feather name="refresh-cw" size={18} color={c.accent} />
            <Text style={[styles.iconLabel, { color: c.muted }]}>Sync</Text>
          </Pressable>
          <Pressable onPress={() => handleSync(true)} style={styles.iconWithLabel}>
            <Feather name="download" size={18} color={c.accent} />
            <Text style={[styles.iconLabel, { color: c.muted }]}>Full</Text>
          </Pressable>
        </View>
      </View>

      <SearchHeaderBar
        title="Product Prices"
        searchValue={search}
        isSearchActive={isSearchActive}
        onSearchActiveChange={setIsSearchActive}
        onSearchChange={setSearch}
        activeFilterCount={activeFilterCount}
        onFilterPress={() => setFilterModalVisible(true)}
        colors={c}
      />

      <FilterStatusBar
        searchQuery={search}
        activeFilters={activeFilters}
        activeFilterCount={activeFilterCount}
        onClearSearch={() => setSearch("")}
        onClearSerialFilter={() => setActiveFilters((p) => ({ ...p, serialized: "all" }))}
        onClearPriceFilter={() => setActiveFilters((p) => ({ ...p, priceRange: "all" }))}
        onClearStockFilter={() => setActiveFilters((p) => ({ ...p, inStockOnly: false }))}
        onClearAllFilters={() =>
          setActiveFilters({ serialized: "all", priceRange: "all", inStockOnly: false })
        }
        colors={c}
      />

      {loading && (
        <Text style={{ color: c.muted, paddingHorizontal: 16, paddingVertical: 6 }}>
          Syncing product prices...
        </Text>
      )}

      <FlatList
        data={filteredProducts}
        keyExtractor={(item, idx) => `${item.sku || item.cd}-${idx}`}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: 24 }}
        onEndReachedThreshold={0.4}
        onEndReached={async () => {
          if (!hasMore || loadingMore) return;
          setLoadingMore(true);
          try {
            await loadLocal(false);
          } finally {
            setLoadingMore(false);
          }
        }}
      />

      {filteredServerResults.length > 0 && (
        <View style={{ borderTopWidth: 1, borderTopColor: c.border }}>
          <View style={{ paddingHorizontal: 16, paddingVertical: 10 }}>
            <Text style={{ color: c.muted, fontSize: typeScale.caption.fontSize, fontWeight: "700" }}>
              Price results from server
            </Text>
          </View>
          <FlatList
            data={filteredServerResults}
            keyExtractor={(item, idx) => `${item.cd || item.id}-${idx}`}
            renderItem={renderItem}
            contentContainerStyle={{ paddingBottom: 24 }}
          />
        </View>
      )}

      <FilterModal
        visible={filterModalVisible}
        activeFilters={activeFilters}
        onClose={() => setFilterModalVisible(false)}
        onApplyFilters={() => setFilterModalVisible(false)}
        onClearAllFilters={() =>
          setActiveFilters({ serialized: "all", priceRange: "all", inStockOnly: false })
        }
        onSerializedChange={(value) => setActiveFilters((p) => ({ ...p, serialized: value }))}
        onPriceRangeChange={(value) => setActiveFilters((p) => ({ ...p, priceRange: value }))}
        onInStockOnlyChange={(value) => setActiveFilters((p) => ({ ...p, inStockOnly: value }))}
        colors={c}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
  },
  backBtn: {
    padding: 6,
    marginRight: 8,
  },
  headerTitle: {
    flex: 1,
    fontSize: typeScale.title.fontSize,
    fontWeight: "900",
  },
  addBtn: {
    padding: 6,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconWithLabel: {
    alignItems: "center",
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  iconLabel: {
    marginTop: 2,
    fontSize: typeScale.nano.fontSize,
    fontWeight: "700",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  rowRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  rowRefreshBtn: {
    padding: 2,
  },
  name: {
    fontSize: typeScale.bodyLg.fontSize,
    fontWeight: "700",
  },
  code: {
    fontSize: typeScale.caption.fontSize,
    marginTop: 2,
  },
  price: {
    fontSize: typeScale.body.fontSize,
    fontWeight: "800",
  },
});
