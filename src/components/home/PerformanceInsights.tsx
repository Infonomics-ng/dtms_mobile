import React from "react";
import { View, Text } from "react-native";
import { Feather } from "@expo/vector-icons";
import { hexToRGBA } from "../../utils/colors";
import { formatCurrencyCompact } from "../../screens/sales/utils";
import SmoothLineChart from "../charts/SmoothLineChart";
import MiniBarChart from "../charts/MiniBarChart";

type PerformanceInsightsProps = {
  colors: any;
  styles: any;
  dailyTrend: number[];
  monthDaily: number[];
  currentDay: number;
  ytdTrend: number[];
  todaySales: number;
  sameTimeLastWeekSales: number;
  bestDayInMonth: number;
  wtdSales: number;
  lastWeekSales: number;
  mtdSales: number;
  ytdSales: number;
  dayVsYesterday: number;
  dayVsLastWeek: number;
  wtdVsLastWeek: number;
  mtdVsLastMonth: number;
  ytdVsLastYear: number;
  round0: (value: number) => number;
  chartInnerWidth: number;
  miniChartWidth: number;
};

const PerformanceInsights: React.FC<PerformanceInsightsProps> = ({
  colors: c,
  styles,
  dailyTrend,
  monthDaily,
  currentDay,
  ytdTrend,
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
  round0,
  chartInnerWidth,
  miniChartWidth,
}) => {
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: c.text }]}>Performance Intelligence</Text>
      <View style={styles.kpiGrid}>
        <View style={[styles.kpiCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.kpiLabel, { color: c.muted }]}>Today vs Yesterday</Text>
          <Text style={[styles.kpiValue, { color: c.text }]}>{formatCurrencyCompact(round0(todaySales))}</Text>
          <View style={styles.kpiRow}>
            <View style={[styles.deltaPill, { backgroundColor: hexToRGBA(dayVsYesterday >= 0 ? c.success : c.warning, 0.14) }]}>
              <Feather name={dayVsYesterday >= 0 ? "arrow-up-right" : "arrow-down-right"} size={12} color={dayVsYesterday >= 0 ? c.success : c.warning} />
              <Text style={[styles.deltaText, { color: dayVsYesterday >= 0 ? c.success : c.warning }]}>
                {Math.abs(dayVsYesterday).toFixed(1)}%
              </Text>
            </View>
            <Text style={[styles.kpiSubtle, { color: c.muted }]}>Yesterday</Text>
          </View>
          <Text style={[styles.kpiFootnote, { color: c.muted }]}>
            Same time last week: {formatCurrencyCompact(round0(sameTimeLastWeekSales))} ({dayVsLastWeek >= 0 ? "+" : "-"}{Math.abs(dayVsLastWeek).toFixed(1)}%)
          </Text>
          <Text style={[styles.kpiFootnote, { color: c.muted }]}>
            Best day this month: {formatCurrencyCompact(round0(bestDayInMonth))}
          </Text>
        </View>

        <View style={[styles.kpiCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.kpiLabel, { color: c.muted }]}>Week to Date</Text>
          <Text style={[styles.kpiValue, { color: c.text }]}>{formatCurrencyCompact(round0(wtdSales))}</Text>
          <View style={styles.kpiRow}>
            <View style={[styles.deltaPill, { backgroundColor: hexToRGBA(wtdVsLastWeek >= 0 ? c.success : c.warning, 0.14) }]}>
              <Feather name={wtdVsLastWeek >= 0 ? "arrow-up-right" : "arrow-down-right"} size={12} color={wtdVsLastWeek >= 0 ? c.success : c.warning} />
              <Text style={[styles.deltaText, { color: wtdVsLastWeek >= 0 ? c.success : c.warning }]}>
                {Math.abs(wtdVsLastWeek).toFixed(1)}%
              </Text>
            </View>
            <Text style={[styles.kpiSubtle, { color: c.muted }]}>vs last week</Text>
          </View>
          <Text style={[styles.kpiFootnote, { color: c.muted }]}>
            Target: beat last week {formatCurrencyCompact(round0(lastWeekSales))}
          </Text>
        </View>

        <View style={[styles.kpiCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.kpiLabel, { color: c.muted }]}>Month to Date</Text>
          <Text style={[styles.kpiValue, { color: c.text }]}>{formatCurrencyCompact(round0(mtdSales))}</Text>
          <View style={styles.kpiRow}>
            <View style={[styles.deltaPill, { backgroundColor: hexToRGBA(mtdVsLastMonth >= 0 ? c.success : c.warning, 0.14) }]}>
              <Feather name={mtdVsLastMonth >= 0 ? "arrow-up-right" : "arrow-down-right"} size={12} color={mtdVsLastMonth >= 0 ? c.success : c.warning} />
              <Text style={[styles.deltaText, { color: mtdVsLastMonth >= 0 ? c.success : c.warning }]}>
                {Math.abs(mtdVsLastMonth).toFixed(1)}%
              </Text>
            </View>
            <Text style={[styles.kpiSubtle, { color: c.muted }]}>vs last MTD</Text>
          </View>
          <Text style={[styles.kpiFootnote, { color: c.muted }]}>
            Through yesterday ({currentDay} days)
          </Text>
        </View>

        <View style={[styles.kpiCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.kpiLabel, { color: c.muted }]}>Year to Date</Text>
          <Text style={[styles.kpiValue, { color: c.text }]}>{formatCurrencyCompact(round0(ytdSales))}</Text>
          <View style={styles.kpiRow}>
            <View style={[styles.deltaPill, { backgroundColor: hexToRGBA(ytdVsLastYear >= 0 ? c.success : c.warning, 0.14) }]}>
              <Feather name={ytdVsLastYear >= 0 ? "arrow-up-right" : "arrow-down-right"} size={12} color={ytdVsLastYear >= 0 ? c.success : c.warning} />
              <Text style={[styles.deltaText, { color: ytdVsLastYear >= 0 ? c.success : c.warning }]}>
                {Math.abs(ytdVsLastYear).toFixed(1)}%
              </Text>
            </View>
            <Text style={[styles.kpiSubtle, { color: c.muted }]}>vs last year</Text>
          </View>
          <Text style={[styles.kpiFootnote, { color: c.muted }]}>Through yesterday</Text>
        </View>
      </View>

      <View style={[styles.trendCard, { backgroundColor: c.surface, borderColor: c.border }]}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.trendTitle, { color: c.text }]}>Daily Trend</Text>
          <Text style={[styles.trendMeta, { color: c.muted }]}>Last 14 days</Text>
        </View>
        <SmoothLineChart
          data={dailyTrend}
          lineColor={c.accent}
          textColor={c.muted}
          chartWidth={chartInnerWidth}
          height={120}
        />
      </View>

      <View style={styles.trendRow}>
        <View style={[styles.trendMiniCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.trendMiniTitle, { color: c.text }]}>Monthly MTD</Text>
          <MiniBarChart data={monthDaily.slice(Math.max(currentDay - 10, 0), currentDay)} barColor={c.info} />
        </View>
        <View style={[styles.trendMiniCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.trendMiniTitle, { color: c.text }]}>YTD Trend</Text>
          <SmoothLineChart
            data={ytdTrend}
            lineColor={c.success}
            textColor={c.muted}
            compact
            chartWidth={miniChartWidth}
            height={80}
          />
        </View>
      </View>
    </View>
  );
};

export default PerformanceInsights;
