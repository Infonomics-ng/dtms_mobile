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
import {
  getLocalCustomers,
  getLocalCustomersPaged,
  removeLocalCustomer,
  replaceCustomers,
} from "../../utils/sync/customerStorage";
import { listShopCustomers, removeShopCustomer } from "../../services/customerApi";
import CustomerSelectModal from "../sales/components/CustomerSelectModal";
import { showMessage } from "../../services/messageService";

export default function CustomerScreen({ navigation }: any) {
  const { theme } = useAppTheme();
  const c = theme.colors;
  const { defaultStore } = useAppSettings();

  const [customers, setCustomers] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectOpen, setSelectOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [activeOnly, setActiveOnly] = useState(true);

  const shopcd = defaultStore?.storecd || "";

  const PAGE_SIZE = 50;

  const loadLocal = async (reset = false) => {
    const nextPage = reset ? 0 : page;
    const rows = await getLocalCustomersPaged(PAGE_SIZE, nextPage * PAGE_SIZE, search);
    setCustomers((prev) => (reset ? rows : [...prev, ...rows]));
    setHasMore(rows.length === PAGE_SIZE);
    setPage(nextPage + 1);
  };

  const syncShopList = async () => {
    if (!shopcd) return;
    setLoading(true);
    try {
      const rows = await listShopCustomers(shopcd);
      if (Array.isArray(rows)) {
        await replaceCustomers(rows as any[], { shopcd });
        await loadLocal(true);
      }
    } catch (error) {
      showMessage({ title: "Sync Failed", message: error instanceof Error ? error.message : "Unable to sync customers" });
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    if (!shopcd) {
      showMessage({ title: "No Shop", message: "Please select a shop before syncing customers." });
      return;
    }
    setRefreshing(true);
    try {
      await syncShopList();
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadLocal(true);
  }, []);

  useEffect(() => {
    if (shopcd) {
      syncShopList();
    }
  }, [shopcd]);

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(0);
      loadLocal(true);
    }, 250);
    return () => clearTimeout(t);
  }, [search]);

  const handleRemove = (item: any) => {
    showMessage({
      title: "Remove Customer",
      message: `Remove ${item.customername}?`,
      buttons: [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            try {
              await removeShopCustomer(shopcd, item.customercd);
              await removeLocalCustomer(item.customercd);
            await loadLocal(true);
          } catch (error) {
            showMessage({
              title: "Remove Failed",
              message: error instanceof Error ? error.message : "Unable to remove customer",
            });
            }
          },
        },
      ],
    });
  };

  const filteredCustomers = useMemo(() => {
    if (!activeOnly) return customers;
    return customers.filter((c) => String(c.activestatus ?? "1") !== "0");
  }, [customers, activeOnly]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (activeOnly) count += 1;
    if (search.trim()) count += 1;
    return count;
  }, [activeOnly, search]);

  const handleStartSale = (item: any) => {
    navigation.navigate("SalesFlow", {
      screen: "SalesScreen",
      params: {
        prefillCustomer: {
          customercd: item.customercd,
          customername: item.customername,
        },
      },
    });
  };

  const renderItem = ({ item }: { item: any }) => (
    <View style={[styles.row, { borderBottomColor: c.border }]}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.name, { color: c.text }]} numberOfLines={1}>
          {item.customername}
        </Text>
        <Text style={[styles.code, { color: c.muted }]} numberOfLines={1}>
          {item.customercd}
        </Text>
        {(item.delivery_address || item.email) && (
          <Text style={[styles.meta, { color: c.muted }]} numberOfLines={1}>
            {item.delivery_address || item.email}
          </Text>
        )}
      </View>
      <View style={styles.rowActions}>
        <Pressable
          onPress={() => handleStartSale(item)}
          style={[styles.sellBtn, { backgroundColor: c.accent }]}
        >
          <Text style={[styles.sellText, { color: c.accentText }]}>Sell</Text>
        </Pressable>
        <Pressable onPress={() => handleRemove(item)} style={styles.removeBtn}>
          <Feather name="trash-2" size={16} color={c.danger} />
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
        <Text style={[styles.headerTitle, { color: c.text }]}>Customers</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Pressable onPress={handleRefresh} style={styles.addBtn}>
            <Feather name="refresh-cw" size={18} color={c.accent} />
          </Pressable>
          <Pressable onPress={() => setSelectOpen(true)} style={styles.addBtn}>
            <Feather name="plus" size={18} color={c.accent} />
          </Pressable>
        </View>
      </View>

      <SearchHeaderBar
        title="Customers"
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
          serialized: "all",
          priceRange: "all",
          inStockOnly: activeOnly,
        }}
        activeFilterCount={activeFilterCount}
        onClearSearch={() => setSearch("")}
        onClearSerialFilter={() => {}}
        onClearPriceFilter={() => {}}
        onClearStockFilter={() => setActiveOnly(false)}
        onClearAllFilters={() => {
          setActiveOnly(false);
          setSearch("");
        }}
        colors={c}
      />

      {loading && (
        <Text style={{ color: c.muted, paddingHorizontal: 16, paddingVertical: 6 }}>
          Syncing customers...
        </Text>
      )}

      <FlatList
        data={filteredCustomers}
        keyExtractor={(item, idx) => `${item.customercd}-${idx}`}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: 24 }}
        refreshing={refreshing}
        onRefresh={handleRefresh}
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

      <CustomerSelectModal
        visible={selectOpen}
        shopcd={shopcd}
        customerType="REGISTERED"
        localCustomers={customers}
        onClose={() => setSelectOpen(false)}
        onSelect={async () => {
          await loadLocal(true);
        }}
        onRefreshLocal={setCustomers}
      />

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
          <Pressable
            onPress={() => setActiveOnly((prev) => !prev)}
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingVertical: 12,
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <Text style={{ color: c.text, fontSize: typeScale.body.fontSize, fontWeight: "700" }}>
              Active customers only
            </Text>
            <Feather name={activeOnly ? "check-circle" : "circle"} size={18} color={c.accent} />
          </Pressable>

          <View style={{ marginTop: 12, flexDirection: "row", gap: 12 }}>
            <Pressable
              onPress={() => setActiveOnly(true)}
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
              onPress={() => setActiveOnly(false)}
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  rowActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginLeft: 8,
  },
  sellBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  sellText: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: "800",
  },
  name: {
    fontSize: typeScale.bodyLg.fontSize,
    fontWeight: "700",
  },
  code: {
    fontSize: typeScale.caption.fontSize,
    marginTop: 2,
  },
  meta: {
    fontSize: typeScale.captionSm.fontSize,
    marginTop: 2,
  },
  removeBtn: {
    padding: 8,
    marginLeft: 8,
  },
});
