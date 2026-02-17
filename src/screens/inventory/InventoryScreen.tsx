import React, { useEffect, useMemo, useState } from "react";
import { View, Text, Pressable, FlatList, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppTheme } from "../../context/ThemeProvider";
import { useAppSettings } from "../../context/SettingsProvider";
import { typeScale } from "../../styles/typeScale";
import SearchHeaderBar from "../../components/common/SearchHeaderBar";
import { ModalShell } from "../../components/modals/ModalShell";
import FilterStatusBar from "../sales/components/product/FilterStatusBar";
import { getLocalInventoryPaged, upsertInventoryItem } from "../../utils/sync/inventoryStorage";
import { SyncService, SYNC_ITEMS_CONFIG } from "../../services/syncService";
import { refreshInventoryItem, searchInventory } from "../../services/inventoryApi";
import { showMessage } from "../../services/messageService";
import { hexToRGBA } from "../../utils/colors";
import GrnTab from "./GrnTab";

export default function InventoryScreen({ navigation }: any) {
  const { theme } = useAppTheme();
  const c = theme.colors;
  const { defaultStore } = useAppSettings();
  const [rows, setRows] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [serverLoading, setServerLoading] = useState(false);
  const [serverResults, setServerResults] = useState<any[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [activeFilters, setActiveFilters] = useState({
    serialized: "all",
    inStockOnly: true,
  });
  const [activeTab, setActiveTab] = useState<"stocks" | "grn">("stocks");
  const [grnRefreshSignal, setGrnRefreshSignal] = useState(0);

  const shopcd = defaultStore?.storecd || "";
  const locationcd = defaultStore?.locationcd || "";

  const PAGE_SIZE = 50;

  const loadLocal = async (reset = false) => {
    if (!shopcd || !locationcd) return;
    const nextPage = reset ? 0 : page;
    const local = await getLocalInventoryPaged(
      shopcd,
      locationcd,
      PAGE_SIZE,
      nextPage * PAGE_SIZE,
      search
    );
    setRows((prev) => (reset ? local : [...prev, ...local]));
    setHasMore(local.length === PAGE_SIZE);
    setPage(nextPage + 1);
  };

  useEffect(() => {
    loadLocal(true);
  }, [shopcd, locationcd]);

  useEffect(() => {
    if (!search.trim()) setServerResults([]);
  }, [search]);

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(0);
      loadLocal(true);
    }, 250);
    return () => clearTimeout(t);
  }, [search]);

  const inventoryItem = SYNC_ITEMS_CONFIG.find((i) => i.key === "inventory");

  const handleSync = async () => {
    if (!inventoryItem) return;
    if (!shopcd || !locationcd) {
      showMessage({ title: "No Shop", message: "Please select a shop and location before syncing inventory." });
      return;
    }
    setLoading(true);
    try {
      await SyncService.syncItem(inventoryItem, { full: true });
      await loadLocal(true);
    } catch (error) {
      showMessage({ title: "Sync Failed", message: error instanceof Error ? error.message : "Unable to sync inventory" });
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshItem = async (itemcd: string) => {
    if (!shopcd || !locationcd) {
      showMessage({ title: "No Shop", message: "Please select a shop and location before refreshing inventory." });
      return;
    }
    const cleanItemcd = String(itemcd || "").trim();
    if (!cleanItemcd) {
      showMessage({ title: "Item Required", message: "Please provide a valid item code." });
      return;
    }
    try {
      const results = await refreshInventoryItem(shopcd, locationcd, cleanItemcd);
      if (Array.isArray(results) && results.length > 0) {
        const row = results[0];
        await upsertInventoryItem({
          shopcd: row.shopcd,
          locationcd: row.locationcd,
          itemcd: row.itemcd,
          itemname: row.itemname || "",
          onhandqty: row.onhandqty,
          isserialize: row.isserialize,
          isairtime: row.isairtime,
        });
        await loadLocal(true);
      } else {
        await upsertInventoryItem({
          shopcd,
          locationcd,
          itemcd: cleanItemcd,
          itemname: "",
          onhandqty: 0,
          isserialize: 0,
          isairtime: 0,
        });
        await loadLocal(true);
        showMessage({ title: "Not Found", message: "Item not found or no stock." });
      }
    } catch (error) {
      showMessage({ title: "Refresh Failed", message: error instanceof Error ? error.message : "Unable to refresh item." });
    }
  };

  const handleServerSearch = async () => {
    const term = search.trim();
    if (!term) return;
    if (!shopcd || !locationcd) {
      showMessage({ title: "No Shop", message: "Please select a shop and location before searching." });
      return;
    }
    setServerLoading(true);
    try {
      const results = await searchInventory(shopcd, locationcd, term, 50);
      setServerResults(Array.isArray(results) ? results : []);
      if (!results || results.length === 0) {
        showMessage({ title: "Not Found", message: "No items matched your search." });
      }
    } catch (error) {
      showMessage({ title: "Search Failed", message: error instanceof Error ? error.message : "Unable to search items" });
    } finally {
      setServerLoading(false);
    }
  };

  const filteredRows = useMemo(() => {
    return rows.filter((item) => {
      if (activeFilters.inStockOnly && Number(item.onhandqty || 0) <= 0) return false;

      if (activeFilters.serialized !== "all") {
        const isSerialized = Number(item.isserialize || 0) === 1;
        const isAirtime = Number(item.isairtime || 0) === 1;
        if (activeFilters.serialized === "serialized" && !isSerialized) return false;
        if (activeFilters.serialized === "non-serialized" && isSerialized) return false;
        if (activeFilters.serialized === "airtime" && !isAirtime) return false;
      }

      return true;
    });
  }, [rows, activeFilters]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (activeFilters.serialized !== "all") count += 1;
    if (activeFilters.inStockOnly) count += 1;
    if (search.trim()) count += 1;
    return count;
  }, [activeFilters, search]);

  const renderItem = ({ item }: { item: any }) => (
    <View style={[styles.row, { borderBottomColor: c.border }]}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <View style={styles.codeRow}>
          <Text style={[styles.code, { color: c.text }]} numberOfLines={1}>
            {item.itemcd}
          </Text>
          {Number(item.isserialize || 0) === 1 && (
            <View style={[styles.tagPill, { backgroundColor: c.surface2, borderColor: c.border }]}>
              <Text style={[styles.tagText, { color: c.text }]}>Serial</Text>
            </View>
          )}
          {Number(item.isairtime || 0) === 1 && (
            <View style={[styles.tagPill, { backgroundColor: c.surface2, borderColor: c.border }]}>
              <Text style={[styles.tagText, { color: c.text }]}>Airtime</Text>
            </View>
          )}
        </View>
        <Text style={[styles.name, { color: c.muted }]} numberOfLines={1}>
          {item.itemname || "—"}
        </Text>
      </View>
      <Text style={[styles.qty, { color: c.accentTextStrong }]}>{Number(item.onhandqty || 0)}</Text>
      <Pressable onPress={() => handleRefreshItem(item.itemcd)} style={styles.refreshBtn}>
        <Feather name="refresh-cw" size={16} color={c.accent} />
      </Pressable>
    </View>
  );

  const triggerGrnRefresh = () => {
    setGrnRefreshSignal((prev) => prev + 1);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={[styles.header, { borderBottomColor: c.border }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Feather name="chevron-left" size={22} color={c.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: c.text }]}>Inventory</Text>
        <Pressable
          onPress={activeTab === "stocks" ? handleSync : triggerGrnRefresh}
          style={styles.addBtn}
        >
          <Feather name="refresh-cw" size={18} color={c.accent} />
        </Pressable>
      </View>

      <View style={[styles.tabRow, { backgroundColor: c.surface, borderBottomColor: c.border }]}>
        <Pressable
          onPress={() => setActiveTab("grn")}
          style={[
            styles.tabPill,
            {
              backgroundColor: activeTab === "grn" ? c.accent : "transparent",
              borderColor: activeTab === "grn" ? c.accent : c.border,
            },
          ]}
        >
          <Text style={[styles.tabText, { color: activeTab === "grn" ? c.accentText : c.text }]}>GRN</Text>
        </Pressable>
        <Pressable
          onPress={() => setActiveTab("stocks")}
          style={[
            styles.tabPill,
            {
              backgroundColor: activeTab === "stocks" ? c.accent : "transparent",
              borderColor: activeTab === "stocks" ? c.accent : c.border,
            },
          ]}
        >
          <Text style={[styles.tabText, { color: activeTab === "stocks" ? c.accentText : c.text }]}>Stocks</Text>
        </Pressable>
      </View>

      {activeTab === "stocks" && (
        <>
          <SearchHeaderBar
            title="Inventory"
            searchValue={search}
            isSearchActive={isSearchActive}
            onSearchActiveChange={setIsSearchActive}
            onSearchChange={setSearch}
            activeFilterCount={activeFilterCount}
            onFilterPress={() => setFilterOpen(true)}
            colors={c}
          />

          <FilterStatusBar
            searchQuery={search}
            activeFilters={{
              serialized: activeFilters.serialized,
              priceRange: "all",
              inStockOnly: activeFilters.inStockOnly,
            }}
            activeFilterCount={activeFilterCount}
            onClearSearch={() => setSearch("")}
            onClearSerialFilter={() => setActiveFilters((p) => ({ ...p, serialized: "all" }))}
            onClearPriceFilter={() => {}}
            onClearStockFilter={() => setActiveFilters((p) => ({ ...p, inStockOnly: false }))}
            onClearAllFilters={() => {
              setActiveFilters({ serialized: "all", inStockOnly: false });
              setSearch("");
            }}
            colors={c}
          />
        </>
      )}

      {activeTab === "stocks" && (
        <>
        {loading && (
          <Text style={{ color: c.muted, paddingHorizontal: 16, paddingVertical: 6 }}>
            Syncing inventory...
          </Text>
        )}

      <FlatList
        data={filteredRows}
        keyExtractor={(item, idx) => `${item.itemcd}-${idx}`}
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

      {serverResults.length > 0 && (
        <View style={{ borderTopWidth: 1, borderTopColor: c.border }}>
          <View style={{ paddingHorizontal: 16, paddingVertical: 10 }}>
            <Text style={{ color: c.muted, fontSize: typeScale.caption.fontSize, fontWeight: "700" }}>
              Results from server
            </Text>
          </View>
          <FlatList
            data={serverResults}
            keyExtractor={(item, idx) => `${item.itemcd}-${idx}`}
            renderItem={({ item }) => (
              <View style={[styles.row, { borderBottomColor: c.border }]}>
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <View style={styles.codeRow}>
                    <Text style={[styles.code, { color: c.text }]} numberOfLines={1}>
                      {item.itemcd}
                    </Text>
                    {Number(item.isserialize || 0) === 1 && (
                      <View style={[styles.tagPill, { backgroundColor: c.surface2, borderColor: c.border }]}>
                        <Text style={[styles.tagText, { color: c.text }]}>Serial</Text>
                      </View>
                    )}
                    {Number(item.isairtime || 0) === 1 && (
                      <View style={[styles.tagPill, { backgroundColor: c.surface2, borderColor: c.border }]}>
                        <Text style={[styles.tagText, { color: c.text }]}>Airtime</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.name, { color: c.muted }]} numberOfLines={1}>
                    {item.itemname || "—"}
                  </Text>
                </View>
                <Pressable
                  onPress={async () => {
                    await handleRefreshItem(String(item.itemcd || ""));
                    setServerResults([]);
                  }}
                  style={styles.refreshBtn}
                >
                  <Feather name="plus-circle" size={16} color={c.accent} />
                </Pressable>
              </View>
            )}
            contentContainerStyle={{ paddingBottom: 24 }}
          />
        </View>
      )}

      <ModalShell
        visible={filterOpen}
        onClose={() => setFilterOpen(false)}
        title="Filters"
        animationType="slide"
        variant="sheet"
        maxHeight="60%"
        closeOnBackdrop={true}
        useSafeArea={true}
        keyboardAvoiding={false}
        backgroundColor={c.surface}
        borderColor={c.border}
        headerBackgroundColor={c.surface2}
        overlayColor="rgba(0, 0, 0, 0.5)"
        closeIconColor={c.text}
      >
        <View style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
          <Text style={{ color: c.text, fontSize: typeScale.body.fontSize, fontWeight: "800", marginBottom: 10 }}>
            Product Type
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {[
              { value: "all", label: "All Types" },
              { value: "serialized", label: "Serialized" },
              { value: "non-serialized", label: "Non-serialized" },
              { value: "airtime", label: "Airtime" },
            ].map((option) => {
              const isActive = activeFilters.serialized === option.value;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => setActiveFilters((p) => ({ ...p, serialized: option.value }))}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 10,
                    borderWidth: 1,
                    backgroundColor: isActive ? hexToRGBA(c.accent, 0.15) : c.surface2,
                    borderColor: isActive ? c.accent : c.border,
                  }}
                >
                  <Text style={{ color: isActive ? c.accent : c.text, fontWeight: "700", fontSize: typeScale.caption.fontSize }}>
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            onPress={() => setActiveFilters((prev) => ({ ...prev, inStockOnly: !prev.inStockOnly }))}
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingVertical: 12,
              marginTop: 18,
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <Text style={{ color: c.text, fontSize: typeScale.body.fontSize, fontWeight: "700" }}>
              In stock only
            </Text>
            <Feather
              name={activeFilters.inStockOnly ? "check-circle" : "circle"}
              size={18}
              color={c.accent}
            />
          </Pressable>

          <View style={{ marginTop: 12, flexDirection: "row", gap: 12 }}>
            <Pressable
              onPress={() => setFilterOpen(false)}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 12,
                alignItems: "center",
                backgroundColor: c.accent,
              }}
            >
              <Text style={{ color: c.accentText, fontWeight: "800" }}>Apply</Text>
            </Pressable>
            <Pressable
              onPress={() => setActiveFilters({ serialized: "all", inStockOnly: false })}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 12,
                alignItems: "center",
                backgroundColor: c.surface2,
                borderWidth: 1,
                borderColor: c.border,
              }}
            >
              <Text style={{ color: c.text, fontWeight: "800" }}>Clear</Text>
            </Pressable>
          </View>
        </View>
      </ModalShell>
        </>
      )}

      {activeTab === "grn" && <GrnTab refreshSignal={grnRefreshSignal} />}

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
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  codeRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  tagPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  tagText: {
    fontSize: typeScale.nano.fontSize,
    fontWeight: "800",
  },
  code: {
    fontSize: typeScale.bodyLg.fontSize,
    fontWeight: "700",
  },
  name: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: "600",
    marginTop: 2,
  },
  qty: {
    fontSize: typeScale.body.fontSize,
    fontWeight: "800",
  },
  refreshBtn: {
    marginLeft: 10,
    padding: 6,
  },
  tabRow: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  tabPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  tabText: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: "900",
  },
});


