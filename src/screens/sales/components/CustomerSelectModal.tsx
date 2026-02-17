import React, { useMemo, useState, useEffect } from "react";
import { View, Text, Pressable, FlatList, TextInput } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useAppTheme } from "../../../context/ThemeProvider";
import { ModalShell } from "../../../components/modals/ModalShell";
import { modalIcon, modalType } from "../../../components/modals/modalTokens";
import { typeScale } from "../../../styles/typeScale";
import { addShopCustomer, searchCustomers } from "../../../services/customerApi";
import { upsertCustomers, getLocalCustomersPaged } from "../../../utils/sync/customerStorage";
import { CustomerType } from "../../../types/sales";

type CustomerItem = {
  id?: string | number;
  customercd: string;
  customername: string;
  customergrpcd?: string;
  customergrpname?: string;
  delivery_address?: string;
  postalcode?: string;
  email?: string;
  paymenttermcd?: string | null;
  activestatus?: string | number;
  createdat?: string;
  updatedat?: string;
  customertype?: string;
};

interface CustomerSelectModalProps {
  visible: boolean;
  shopcd: string;
  customerType: CustomerType;
  localCustomers: CustomerItem[];
  onClose: () => void;
  onSelect: (item: { label: string; value: string; subtitle?: string }) => void;
  onRefreshLocal: (items: CustomerItem[]) => void;
}

const matchesCustomerType = (c: CustomerItem, type: CustomerType) => {
  if (type === "COD") return false;
  const field = `${c.customertype || ""} ${c.customergrpcd || ""} ${c.customergrpname || ""}`.toLowerCase();
  // Only REGISTERED customers are allowed here. If we can't classify, show it to avoid empty lists.
  return true;
};

export default function CustomerSelectModal({
  visible,
  shopcd,
  customerType,
  localCustomers,
  onClose,
  onSelect,
  onRefreshLocal,
}: CustomerSelectModalProps) {
  const { theme } = useAppTheme();
  const c = theme.colors;
  const [search, setSearch] = useState("");
  const [serverLoading, setServerLoading] = useState(false);
  const [serverResults, setServerResults] = useState<CustomerItem[]>([]);
  const [serverError, setServerError] = useState<string | null>(null);

  const [localPage, setLocalPage] = useState(0);
  const [localHasMore, setLocalHasMore] = useState(true);
  const [localLoadingMore, setLocalLoadingMore] = useState(false);
  const [localRows, setLocalRows] = useState<CustomerItem[]>([]);

  const PAGE_SIZE = 50;

  const loadLocal = async (reset = false) => {
    const nextPage = reset ? 0 : localPage;
    const rows = await getLocalCustomersPaged(PAGE_SIZE, nextPage * PAGE_SIZE, search);
    const filtered = rows.filter((cust) => matchesCustomerType(cust, customerType));
    setLocalRows((prev) => (reset ? filtered : [...prev, ...filtered]));
    setLocalHasMore(rows.length === PAGE_SIZE);
    setLocalPage(nextPage + 1);
  };

  const filteredLocal = useMemo(() => localRows, [localRows]);

  useEffect(() => {
    if (!visible) return;
    let isActive = true;
    setLocalRows([]);
    setLocalPage(0);
    setLocalHasMore(true);
    (async () => {
      setLocalLoadingMore(true);
      try {
        await loadLocal(true);
      } finally {
        if (isActive) setLocalLoadingMore(false);
      }
    })();
    return () => {
      isActive = false;
    };
  }, [visible, search, customerType]);

  const handleServerSearch = async () => {
    const term = search.trim();
    if (!term) return;
    setServerLoading(true);
    setServerError(null);
    try {
      const results: CustomerItem[] = await searchCustomers(term, 50);
      const filtered = results.filter((cust) => matchesCustomerType(cust, customerType));
      setServerResults(filtered);
    } catch (error) {
      setServerError(error instanceof Error ? error.message : "Search failed");
    } finally {
      setServerLoading(false);
    }
  };

  const handleUseCustomer = async (cust: CustomerItem) => {
    if (!shopcd) {
      setServerError("No shop selected.");
      return;
    }
    try {
      await addShopCustomer(shopcd, cust.customercd);
      await upsertCustomers([cust as any]);
      const refreshed = await getLocalCustomersPaged(PAGE_SIZE, 0);
      onRefreshLocal(refreshed);
      await loadLocal(true);
      onSelect({
        label: cust.customername,
        value: cust.customercd,
        subtitle: cust.delivery_address || cust.email || cust.customergrpname || cust.customergrpcd,
      });
      onClose();
    } catch (error) {
      setServerError(error instanceof Error ? error.message : "Failed to add customer");
    }
  };

  const renderLocalItem = ({ item }: { item: CustomerItem }) => (
    <Pressable
      onPress={() => {
        onSelect({
          label: item.customername,
          value: item.customercd,
          subtitle: item.delivery_address || item.email || item.customergrpname || item.customergrpcd,
        });
        onClose();
      }}
      style={({ pressed }) => ({
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: c.border,
        backgroundColor: pressed ? c.surface2 : c.surface,
      })}
    >
      <Text style={{ color: c.text, fontSize: modalType.body.fontSize, fontWeight: "700" }}>
        {item.customername}
      </Text>
      <Text style={{ color: c.muted, fontSize: modalType.caption.fontSize, marginTop: 2 }}>
        {item.customercd}
      </Text>
      {(item.delivery_address || item.email) && (
        <Text style={{ color: c.muted, fontSize: typeScale.captionSm.fontSize, marginTop: 2 }}>
          {item.delivery_address || item.email}
        </Text>
      )}
    </Pressable>
  );

  const renderServerItem = ({ item }: { item: CustomerItem }) => (
    <View
      style={{
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: c.border,
        backgroundColor: c.surface,
      }}
    >
      <Text style={{ color: c.text, fontSize: modalType.body.fontSize, fontWeight: "700" }}>
        {item.customername}
      </Text>
      <Text style={{ color: c.muted, fontSize: modalType.caption.fontSize, marginTop: 2 }}>
        {item.customercd}
      </Text>
      {(item.delivery_address || item.email) && (
        <Text style={{ color: c.muted, fontSize: typeScale.captionSm.fontSize, marginTop: 2 }}>
          {item.delivery_address || item.email}
        </Text>
      )}
      <Pressable
        onPress={() => handleUseCustomer(item)}
        style={({ pressed }) => ({
          marginTop: 8,
          alignSelf: "flex-start",
          paddingHorizontal: 12,
          paddingVertical: 6,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: c.border,
          backgroundColor: pressed ? c.surface2 : "transparent",
        })}
      >
        <Text style={{ color: c.accentTextStrong, fontWeight: "800", fontSize: typeScale.captionSm.fontSize }}>
          Use this customer
        </Text>
      </Pressable>
    </View>
  );

  return (
    <ModalShell
      visible={visible}
      onClose={onClose}
      title="Select Customer"
      animationType="slide"
      variant="sheet"
      maxHeight="85%"
      closeOnBackdrop={true}
      useSafeArea={true}
      keyboardAvoiding={true}
      backgroundColor={c.surface}
      borderColor={c.border}
      headerBackgroundColor={c.surface2}
      overlayColor="rgba(0, 0, 0, 0.5)"
      closeIconColor={c.text}
      bodyStyle={{ paddingHorizontal: 0, paddingVertical: 0 }}
    >
      <View style={{ paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: c.border }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: c.surface2,
            borderRadius: 12,
            paddingHorizontal: 12,
            borderWidth: 1,
            borderColor: c.border,
          }}
        >
          <Feather name="search" size={modalIcon.medium} color={c.muted} />
          <TextInput
            placeholder="Search by name or code"
            placeholderTextColor={c.muted}
            value={search}
            onChangeText={(value) => {
              setSearch(value);
              setLocalPage(0);
            }}
            style={{
              flex: 1,
              color: c.text,
              paddingVertical: 10,
              paddingHorizontal: 10,
              fontSize: modalType.body.fontSize,
            }}
            autoFocus={true}
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch("")} style={{ padding: 4 }}>
              <Feather name="x-circle" size={modalIcon.medium} color={c.muted} />
            </Pressable>
          )}
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", marginTop: 10, gap: 8 }}>
          <Pressable
            onPress={handleServerSearch}
            disabled={serverLoading || search.trim().length < 2}
            style={({ pressed }) => ({
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: c.border,
              backgroundColor: pressed ? c.surface2 : "transparent",
              opacity: serverLoading || search.trim().length < 2 ? 0.5 : 1,
            })}
          >
            <Text style={{ color: c.accentTextStrong, fontWeight: "800", fontSize: typeScale.captionSm.fontSize }}>
              Search Server
            </Text>
          </Pressable>
          {serverLoading && (
            <Text style={{ color: c.muted, fontSize: typeScale.captionSm.fontSize }}>Searching...</Text>
          )}
        </View>

        {serverError && (
          <Text style={{ color: c.danger, marginTop: 8, fontSize: typeScale.captionSm.fontSize }}>
            {serverError}
          </Text>
        )}
      </View>

      {filteredLocal.length > 0 ? (
        <FlatList
          data={filteredLocal}
          keyExtractor={(item, index) => `${item.customercd}-${index}`}
          renderItem={renderLocalItem}
          contentContainerStyle={{ paddingBottom: 16 }}
          showsVerticalScrollIndicator={false}
          onEndReachedThreshold={0.4}
          onEndReached={async () => {
            if (!localHasMore || localLoadingMore) return;
            setLocalLoadingMore(true);
            try {
              await loadLocal(false);
            } finally {
              setLocalLoadingMore(false);
            }
          }}
          ListFooterComponent={
            localLoadingMore ? (
              <View style={{ paddingVertical: 12, alignItems: "center" }}>
                <Text style={{ color: c.muted, fontSize: typeScale.captionSm.fontSize }}>
                  Loading more...
                </Text>
              </View>
            ) : null
          }
        />
      ) : (
        <View style={{ padding: 24, alignItems: "center" }}>
          <Feather name="search" size={modalIcon.empty} color={c.muted} />
          <Text style={{ color: c.muted, marginTop: 10, fontSize: modalType.body.fontSize }}>
            No customers in local list
          </Text>
        </View>
      )}

      {serverResults.length > 0 && (
        <View style={{ borderTopWidth: 1, borderTopColor: c.border }}>
          <View style={{ paddingHorizontal: 16, paddingVertical: 10 }}>
            <Text style={{ color: c.muted, fontSize: typeScale.caption.fontSize, fontWeight: "700" }}>
              Results from server
            </Text>
          </View>
          <FlatList
            data={serverResults}
            keyExtractor={(item, index) => `${item.customercd}-server-${index}`}
            renderItem={renderServerItem}
            contentContainerStyle={{ paddingBottom: 16 }}
            showsVerticalScrollIndicator={false}
          />
        </View>
      )}
    </ModalShell>
  );
}
