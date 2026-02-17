import React from "react";
import { View, Text, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import { hexToRGBA } from "../../utils/colors";
import { formatCurrency, formatCurrencyCompact } from "../../screens/sales/utils";

type SummaryCardProps = {
  colors: any;
  styles: any;
  summary: any;
  summaryMeta: { asOf?: string; isEmpty?: boolean };
  refreshing: boolean;
  onRefresh: () => void;
  onSeeAll?: () => void;
  round0: (value: number) => number;
  onTopItemPress: (item: any) => void;
  showTopItems?: boolean;
};

export const SummaryCard: React.FC<SummaryCardProps> = ({
  colors: c,
  styles,
  summary,
  summaryMeta,
  refreshing,
  onRefresh,
  onSeeAll,
  round0,
  onTopItemPress,
  showTopItems = true,
}) => {
  return (
    <View style={[styles.statsCard, { backgroundColor: c.surface, borderColor: c.border }]}>
      <View style={styles.statsHeader}>
        <View>
          <Text style={[styles.statsTitle, { color: c.text }]}>Today's Summary</Text>
          {summaryMeta.asOf && (
            <Text style={[styles.statsMeta, { color: c.muted }]}>
              As of {new Date(summaryMeta.asOf).toLocaleString()}
              {summaryMeta.isEmpty ? " - No sales today" : ""}
            </Text>
          )}
        </View>
        <View style={styles.summaryActions}>
          <Pressable
            onPress={onRefresh}
            disabled={refreshing}
            style={({ pressed }) => [
              styles.iconButton,
              {
                backgroundColor: pressed ? c.surface2 : c.surface,
                borderColor: c.border,
                opacity: refreshing ? 0.5 : 1,
              },
            ]}
          >
            <Feather name="refresh-cw" size={14} color={c.muted} />
          </Pressable>
          {onSeeAll ? (
            <Pressable onPress={onSeeAll} style={styles.summarySeeAll}>
              <Text style={[styles.seeAllText, { color: c.accentTextStrong }]}>See All</Text>
              <Feather name="bar-chart-2" size={16} color={c.accent} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: c.text }]}>
            {formatCurrencyCompact(round0(summary?.salesTotal ?? 0))}
          </Text>
          <Text style={[styles.statLabel, { color: c.muted }]}>Sales</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: c.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: c.text }]}>{summary?.salesCount ?? 0}</Text>
          <Text style={[styles.statLabel, { color: c.muted }]}>Quantity</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: c.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: c.text }]}>
            {formatCurrencyCompact(round0(summary?.averageSale ?? 0))}
          </Text>
          <Text style={[styles.statLabel, { color: c.muted }]}>Avg (30d)</Text>
        </View>
      </View>

      {showTopItems && summary?.topItems?.length ? (
        <View style={styles.topItems}>
          {summary.topItems.slice(0, 3).map((item: any) => (
            <Pressable
              key={item.itemcd}
              onPress={() => onTopItemPress(item)}
              style={({ pressed }) => [
                styles.topProduct,
                { backgroundColor: hexToRGBA(c.accent, 0.1), opacity: pressed ? 0.9 : 1 },
              ]}
            >
              <Feather name="award" size={14} color={c.accent} />
              <View style={styles.topProductRow}>
                <Text style={[styles.topProductQty, { color: c.accentTextStrong }]}>{item.qty}</Text>
                <Text
                  style={[styles.topProductText, { color: c.accentTextStrong }]}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  - {item.itemname}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
};

type RecentSalesCardProps = {
  colors: any;
  styles: any;
  recentSales: any[];
  recentMeta: { asOf?: string; isEmpty?: boolean };
  onSeeAll: () => void;
  onRecentSalePress: (sale: any) => void;
  round0: (value: number) => number;
};

export const RecentSalesCard: React.FC<RecentSalesCardProps> = ({
  colors: c,
  styles,
  recentSales,
  recentMeta,
  onSeeAll,
  onRecentSalePress,
  round0,
}) => {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: c.text }]}>Recent Sales</Text>
        <View style={styles.summaryActions}>
          <Pressable onPress={onSeeAll}>
            <Text style={[styles.seeAllText, { color: c.accentTextStrong }]}>See All</Text>
          </Pressable>
        </View>
      </View>
      {recentMeta.asOf && (
        <Text style={[styles.recentMeta, { color: c.muted }]}>
          As of {new Date(recentMeta.asOf).toLocaleString()}
          {recentMeta.isEmpty ? " - No sales today" : ""}
        </Text>
      )}

      <View style={[styles.recentSalesCard, { backgroundColor: c.surface, borderColor: c.border }]}>
        {recentSales.map((sale, index) => (
          <Pressable
            key={`${sale.customercd}-${index}`}
            onPress={() => onRecentSalePress(sale)}
            style={({ pressed }) => [
              styles.saleRow,
              index < recentSales.length - 1 && {
                borderBottomWidth: 1,
                borderBottomColor: c.border,
              },
              pressed && { backgroundColor: c.surface2 },
            ]}
          >
            <View style={styles.saleInfo}>
              <Text style={[styles.customerName, { color: c.text }]}>{sale.customername}</Text>
              <Text style={[styles.saleTime, { color: c.muted }]}>
                {sale.lastSaleDate ? new Date(sale.lastSaleDate).toLocaleDateString() : "-"}
              </Text>
            </View>
            <View style={styles.saleRight}>
              <Text style={[styles.saleAmount, { color: c.text }]}>
                {formatCurrency(round0(sale.totalAmount))}
              </Text>
              <View style={[styles.statusBadge, { backgroundColor: hexToRGBA(c.success, 0.1) }]}>
                <Text style={[styles.statusText, { color: c.success }]}>{sale.salesCount} sales</Text>
              </View>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
};

export default SummaryCard;
