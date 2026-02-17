import React, { useCallback, useEffect, useMemo, useState } from "react";
import { View, Text, Pressable, FlatList, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useAppTheme } from "../../context/ThemeProvider";
import { useAppSettings } from "../../context/SettingsProvider";
import { useAuth } from "../../context/AuthContext";
import { typeScale } from "../../styles/typeScale";
import SearchBar from "../../components/common/SearchBar";
import { PrimaryButton } from "../../components/ui/PrimaryButton";
import { showMessage } from "../../services/messageService";
import { fetchDealerGrnList, receiveTradeGrn } from "../../services/tradeGrnApi";

type GrnRow = {
  id?: number | string;
  transno?: string;
  transdate?: string;
  itemcd?: string;
  itemname?: string;
  quantity?: number;
  serialno?: string;
  secondserialno?: string;
  deliverystatus?: string;
  inv_int_status?: string;
  inv_int_msg?: string;
  def_shopname?: string;
  def_locationname?: string;
};

type GrnTabProps = {
  refreshSignal?: number;
};

const formatDateIso = (date = new Date()) => {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

const getRowKey = (row: GrnRow, idx: number) =>
  String(row.id ?? row.transno ?? row.serialno ?? row.secondserialno ?? idx);

export default function GrnTab({ refreshSignal = 0 }: GrnTabProps) {
  const { theme } = useAppTheme();
  const c = theme.colors;
  const { defaultStore } = useAppSettings();
  const { user } = useAuth() as any;

  const [rows, setRows] = useState<GrnRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "Pending" | "Error">("all");
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [approving, setApproving] = useState(false);

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchDealerGrnList({ decoratedCols: [] });
      setRows(Array.isArray(data) ? data : []);
    } catch (error) {
      showMessage({
        title: "GRN Load Failed",
        message: error instanceof Error ? error.message : "Unable to load GRN list.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  useEffect(() => {
    if (refreshSignal > 0) {
      loadRows();
    }
  }, [refreshSignal, loadRows]);

  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (statusFilter !== "all" && String(row.inv_int_status || "") !== statusFilter) return false;
      if (!term) return true;
      return [
        row.transno,
        row.itemname,
        row.itemcd,
        row.serialno,
        row.secondserialno,
        row.def_shopname,
      ]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(term));
    });
  }, [rows, search, statusFilter]);

  const selectedRows = useMemo(() => {
    return filteredRows.filter((row, idx) => selected[getRowKey(row, idx)]);
  }, [filteredRows, selected]);

  const toggleRow = (row: GrnRow, idx: number) => {
    const key = getRowKey(row, idx);
    setSelected((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleSelectAll = () => {
    if (filteredRows.length === 0) return;
    const allSelected = filteredRows.every((row, idx) => selected[getRowKey(row, idx)]);
    if (allSelected) {
      const next = { ...selected };
      filteredRows.forEach((row, idx) => {
        delete next[getRowKey(row, idx)];
      });
      setSelected(next);
    } else {
      const next = { ...selected };
      filteredRows.forEach((row, idx) => {
        next[getRowKey(row, idx)] = true;
      });
      setSelected(next);
    }
  };

  const handleApprove = async () => {
    if (selectedRows.length === 0 || approving) {
      showMessage({ title: "Select GRN", message: "Please select at least one row to receive." });
      return;
    }

    const grnrows = selectedRows.map((row) => ({
      id: row.id,
      transno: row.transno,
      serialno: row.serialno,
      secondserialno: row.secondserialno,
    }));

    const grnhd = {
      operation: "Receive",
      id: null,
      shopcd: defaultStore?.storecd ?? "",
      shopname: defaultStore?.storeName ?? "",
      locationcd: defaultStore?.locationcd ?? "",
      locationname: defaultStore?.locationName ?? "",
      versionno: 1,
      transdate: formatDateIso(new Date()),
      latitude: 0,
      longitude: 0,
      transtypecd: "DealerGRN",
    };

    const payload = {
      action: "DealerGRN",
      operation: "Receive",
      comment: "Bulk Approval",
      grnhd,
      grnrows,
      createdby: user?.identity ?? user?.user?.identity ?? "",
    };

    setApproving(true);
    try {
      const resp = await receiveTradeGrn(payload);
      const grnstatus = resp?.grnstatus ?? { status: "failed" };
      if (grnstatus.status === "failed" || grnstatus.status === "error") {
        showMessage({
          title: "GRN Issue",
          message: "One or more transactions failed. Check Inventory/GRN message for details.",
        });
      } else {
        showMessage({ title: "Success", message: "GRN processing completed successfully." });
      }
      setSelected({});
      await loadRows();
    } catch (error) {
      showMessage({
        title: "GRN Failed",
        message: error instanceof Error ? error.message : "Error occurred while processing GRN.",
      });
    } finally {
      setApproving(false);
    }
  };

  const statusPill = (label: string, active: boolean) => (
    <Pressable
      key={label}
      onPress={() => setStatusFilter(label as any)}
      style={[
        styles.filterPill,
        {
          backgroundColor: active ? c.accent : c.surface2,
          borderColor: active ? c.accent : c.border,
        },
      ]}
    >
      <Text style={{ color: active ? c.accentText : c.text, fontWeight: "800", fontSize: typeScale.caption.fontSize }}>
        {label}
      </Text>
    </Pressable>
  );

  const renderItem = ({ item, index }: { item: GrnRow; index: number }) => {
    const isSelected = !!selected[getRowKey(item, index)];
    const status = String(item.inv_int_status || "Pending");
    const statusColor =
      status === "Error" ? c.warning : status === "Pending" ? c.info ?? c.accent : c.success ?? c.accent;

    return (
      <Pressable
        onPress={() => toggleRow(item, index)}
        style={[
          styles.card,
          {
            backgroundColor: isSelected ? c.surface2 : c.surface,
            borderColor: isSelected ? c.accent : c.border,
          },
        ]}
      >
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: c.text }]} numberOfLines={1}>
              {item.transno || "Transaction"}
            </Text>
            <Text style={{ color: c.muted, fontSize: typeScale.captionSm.fontSize }}>
              {item.transdate ? new Date(item.transdate).toLocaleDateString() : ""}
            </Text>
          </View>
          <View style={[styles.statusPill, { backgroundColor: statusColor + "22", borderColor: statusColor }]}>
            <Text style={{ color: statusColor, fontSize: typeScale.nano.fontSize, fontWeight: "800" }}>{status}</Text>
          </View>
        </View>

        <Text style={[styles.itemName, { color: c.text }]} numberOfLines={2}>
          {item.itemname || item.itemcd || "Item"}
        </Text>
        <Text style={[styles.itemMeta, { color: c.muted }]} numberOfLines={1}>
          {item.itemcd ? `Item: ${item.itemcd}` : ""}
          {item.serialno ? `  •  Serial: ${item.serialno}` : ""}
        </Text>

        <View style={styles.cardFooter}>
          <View>
            <Text style={{ color: c.muted, fontSize: typeScale.captionSm.fontSize }}>
              Qty
            </Text>
            <Text style={{ color: c.text, fontWeight: "900", fontSize: typeScale.bodyLg.fontSize }}>
              {Number(item.quantity || 0)}
            </Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={{ color: c.muted, fontSize: typeScale.captionSm.fontSize }}>
              Arrival
            </Text>
            <Text style={{ color: c.text, fontWeight: "700" }} numberOfLines={1}>
              {item.def_shopname || "Default Shop"}
            </Text>
            <Text style={{ color: c.muted, fontSize: typeScale.captionSm.fontSize }} numberOfLines={1}>
              {item.def_locationname || ""}
            </Text>
          </View>
          <View style={styles.checkBox}>
            <Feather name={isSelected ? "check-circle" : "circle"} size={18} color={isSelected ? c.accent : c.muted} />
          </View>
        </View>
        {item.inv_int_msg ? (
          <Text style={[styles.msgText, { color: c.warning }]} numberOfLines={2}>
            {item.inv_int_msg}
          </Text>
        ) : null}
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <View style={styles.grnHeader}>
          <Text style={[styles.sectionTitle, { color: c.text }]}>Goods Received</Text>
          <Pressable onPress={loadRows} style={styles.refreshBtn} disabled={loading}>
            <Feather name="refresh-cw" size={16} color={c.accent} />
            <Text style={{ color: c.accent, fontWeight: "800", fontSize: typeScale.captionSm.fontSize }}>
              Refresh
            </Text>
          </Pressable>
        </View>
        <Text style={{ color: c.muted, fontSize: typeScale.captionSm.fontSize }}>
          {loading ? "Loading GRN list..." : `${filteredRows.length} items`}
        </Text>
      </View>

      <SearchBar
        value={search}
        onChangeText={setSearch}
        placeholder="Search transaction, item or serial"
        onSearchPress={loadRows}
        searching={loading}
        actionLabel="Reload"
        loadingLabel="Loading..."
        colors={c}
        showAction={false}
      />

      <View style={styles.filterRow}>
        {statusPill("all", statusFilter === "all")}
        {statusPill("Pending", statusFilter === "Pending")}
        {statusPill("Error", statusFilter === "Error")}
        <Pressable onPress={toggleSelectAll} style={styles.selectAllBtn}>
          <Text style={{ color: c.accent, fontWeight: "800", fontSize: typeScale.captionSm.fontSize }}>
            {selectedRows.length === filteredRows.length && filteredRows.length > 0 ? "Clear" : "Select all"}
          </Text>
        </Pressable>
      </View>

      <FlatList
        data={filteredRows}
        keyExtractor={(item, idx) => getRowKey(item, idx)}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: 120, paddingHorizontal: 16, paddingTop: 8 }}
        refreshing={loading}
        onRefresh={loadRows}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyState}>
              <Text style={{ color: c.muted, fontSize: typeScale.body.fontSize }}>No GRN items found.</Text>
            </View>
          ) : null
        }
      />

      <View style={[styles.actionBar, { borderTopColor: c.border, backgroundColor: c.surface }]}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: c.muted, fontSize: typeScale.captionSm.fontSize }}>Selected</Text>
          <Text style={{ color: c.text, fontWeight: "900", fontSize: typeScale.bodyLg.fontSize }}>
            {selectedRows.length}
          </Text>
        </View>
        <PrimaryButton
          title="Receive GRN"
          onPress={handleApprove}
          loading={approving}
          disabled={selectedRows.length === 0 || approving}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grnHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontSize: typeScale.titleSm.fontSize,
    fontWeight: "900",
  },
  refreshBtn: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  filterRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 6,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  selectAllBtn: {
    marginLeft: "auto",
  },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  cardTitle: {
    fontSize: typeScale.bodyLg.fontSize,
    fontWeight: "800",
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  itemName: {
    fontSize: typeScale.body.fontSize,
    fontWeight: "700",
  },
  itemMeta: {
    marginTop: 4,
    fontSize: typeScale.caption.fontSize,
  },
  cardFooter: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  checkBox: {
    paddingLeft: 6,
  },
  msgText: {
    marginTop: 8,
    fontSize: typeScale.captionSm.fontSize,
    fontWeight: "700",
  },
  emptyState: {
    padding: 24,
    alignItems: "center",
  },
  actionBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: "row",
    gap: 12,
    borderTopWidth: 1,
  },
});
