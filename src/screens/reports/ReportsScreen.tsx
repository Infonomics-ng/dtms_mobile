import React, { useCallback, useMemo, useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Dimensions,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppTheme } from "../../context/ThemeProvider";
import { useAppSettings } from "../../context/SettingsProvider";
import { useFocusEffect } from "@react-navigation/native";
import DatePickerModal from "../../components/DatePickerModal";
import { typeScale } from "../../styles/typeScale";
import { hexToRGBA } from "../../utils/colors";
import { formatCurrency, formatCurrencyCompact } from "../sales/utils";
import SmoothLineChart from "../../components/charts/SmoothLineChart";
import BarChart from "../../components/charts/BarChart";
import { SummaryCard } from "../../components/home/ActionableInsights";
import {
  fetchReportsDashboard,
  getCachedReportsDashboard,
  setCachedReportsDashboard,
  shouldRefreshReportsOnce,
  clearReportsRefreshFlag,
} from "../../services/reportApi";

const { width } = Dimensions.get("window");
const chartInnerWidth = width - 64;
const chartHeight = 160;
const REPORT_SCOPE_KEY = "reports_scope_preference";

type TopCustomer = { name: string; count: number; amount: number };
type TopItem = { name: string; qty: number; amount: number };
type InsightItem = { icon: string; text: string; tone: string };

const ReportsScreen = () => {
  const { theme, mode } = useAppTheme();
  const c = theme.colors;
  const { defaultStore } = useAppSettings();
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState<any>(null);
  const [reportError, setReportError] = useState<string | null>(null);
  const [scope, setScope] = useState<"my" | "store">("my");
  const [hasReportCache, setHasReportCache] = useState<boolean | null>(null);
  const [reportDate, setReportDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const reportDateKey = useMemo(
    () => reportDate.toISOString().slice(0, 10),
    [reportDate]
  );
  const reportDateLabel = useMemo(() => {
    const day = String(reportDate.getDate()).padStart(2, "0");
    const month = String(reportDate.getMonth() + 1).padStart(2, "0");
    const year = String(reportDate.getFullYear()).slice(-2);
    return `${day}-${month}-${year}`;
  }, [reportDate]);

  useEffect(() => {
    (async () => {
      const stored = await AsyncStorage.getItem(REPORT_SCOPE_KEY);
      if (stored === "my" || stored === "store") {
        setScope(stored);
      }
    })();
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(REPORT_SCOPE_KEY, scope);
  }, [scope]);

  const loadCached = useCallback(async () => {
    if (!defaultStore?.storecd || !defaultStore?.locationcd) return;
    const cached = await getCachedReportsDashboard(
      defaultStore.storecd,
      defaultStore.locationcd,
      scope,
      reportDateKey
    );
    if (cached?.data) {
      setReportData(cached.data);
      setHasReportCache(true);
    } else {
      setHasReportCache(false);
    }
  }, [defaultStore?.storecd, defaultStore?.locationcd, scope, reportDateKey]);

  const loadReport = useCallback(async () => {
    if (!defaultStore?.storecd || !defaultStore?.locationcd) return;
    setLoading(true);
    setReportError(null);
    try {
      const res = await fetchReportsDashboard({
        shopcd: defaultStore.storecd,
        locationcd: defaultStore.locationcd,
        asOfDate: reportDateKey,
        scope,
      });
      if (res) {
        setReportData(res);
        setHasReportCache(true);
        await setCachedReportsDashboard(
          defaultStore.storecd,
          defaultStore.locationcd,
          scope,
          reportDateKey,
          {
            asOf: res.asOf || new Date().toISOString(),
            baseDate: res.baseDate,
            scope,
            data: res,
          }
        );
      }
    } catch (err: any) {
      setReportError(err?.message || "Failed to load reports");
    } finally {
      setLoading(false);
    }
  }, [defaultStore?.storecd, defaultStore?.locationcd, scope, reportDateKey]);

  useEffect(() => {
    loadCached();
  }, [loadCached]);

  useEffect(() => {
    if (hasReportCache === false) {
      loadReport();
    }
  }, [hasReportCache, loadReport]);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      (async () => {
        if (!isActive) return;
        const shouldRefresh = await shouldRefreshReportsOnce(scope);
        if (shouldRefresh) {
          await loadReport();
          await clearReportsRefreshFlag(scope);
          return;
        }
        if (hasReportCache === false) {
          await loadReport();
        }
      })();
      return () => {
        isActive = false;
      };
    }, [loadReport, hasReportCache, scope])
  );

  const dailySales = useMemo(
    () => (reportData?.data?.dailySales || []).map((row: any) => Number(row.total || 0)),
    [reportData?.data?.dailySales]
  );
  const weeklySales = useMemo(
    () => (reportData?.data?.weeklySales || []).map((row: any) => Number(row.total || 0)),
    [reportData?.data?.weeklySales]
  );
  const monthlySales = useMemo(
    () => (reportData?.data?.monthlySales || []).map((row: any) => Number(row.total || 0)),
    [reportData?.data?.monthlySales]
  );
  const ytdTrend = monthlySales.reduce((acc: number[], value: number) => {
    const prev = acc[acc.length - 1] || 0;
    acc.push(prev + value);
    return acc;
  }, []);
  const monthDaily = useMemo(
    () => (reportData?.data?.monthDaily || []).map((row: any) => Number(row.total || 0)),
    [reportData?.data?.monthDaily]
  );
  const lastMonthDaily = useMemo(
    () => (reportData?.data?.lastMonthDaily || []).map((row: any) => Number(row.total || 0)),
    [reportData?.data?.lastMonthDaily]
  );
  const ytdSales = Number(reportData?.data?.ytdSales || 0);
  const lastYearYtdSales = Number(reportData?.data?.lastYearYtdSales || 0);

  const summaryKpi = reportData?.data?.kpis || {};

  const topCustomers: TopCustomer[] = useMemo(
    () =>
      (reportData?.data?.topCustomers || []).map((row: any) => ({
        name: row.customername || row.customercd || "Customer",
        count: Number(row.salesCount || 0),
        amount: Number(row.totalAmount || 0),
      })),
    [reportData?.data?.topCustomers]
  );

  const topItems: TopItem[] = useMemo(
    () =>
      (reportData?.data?.topItems || []).map((row: any) => ({
        name: row.itemname || row.itemcd || "Item",
        qty: Number(row.qty || 0),
        amount: Number(row.amount || 0),
      })),
    [reportData?.data?.topItems]
  );
  const summaryData = useMemo(
    () => ({
      salesTotal: Number(summaryKpi.todaySales || 0),
      salesCount: Number(summaryKpi.transactions || 0),
      averageSale: Number(summaryKpi.avgTicket || 0),
      topItems: topItems,
    }),
    [summaryKpi.todaySales, summaryKpi.transactions, summaryKpi.avgTicket, topItems]
  );

  const todaySales = dailySales.length ? dailySales[dailySales.length - 1] : 0;
  const yesterdaySales = dailySales.length > 1 ? dailySales[dailySales.length - 2] : 0;
  const dayDelta = yesterdaySales ? ((todaySales - yesterdaySales) / yesterdaySales) * 100 : 0;
  const sameTimeLastWeekSales = dailySales.length > 7 ? dailySales[dailySales.length - 8] : yesterdaySales;
  const weekSales = weeklySales.length ? weeklySales[weeklySales.length - 1] : 0;
  const weekAvg = weeklySales.length
    ? weeklySales.reduce((acc: number, v: number) => acc + v, 0) / weeklySales.length
    : 0;
  const weekDelta = weekAvg ? ((weekSales - weekAvg) / weekAvg) * 100 : 0;
  const monthSales = monthlySales.length ? monthlySales[monthlySales.length - 1] : 0;
  const ytdDelta = ((ytdSales - lastYearYtdSales) / lastYearYtdSales) * 100;
  const bestDayIndex = dailySales.length ? dailySales.indexOf(Math.max(...dailySales)) : 0;
  const currentDay = Math.min(Math.max(new Date().getDate(), 1), monthDaily.length);
  const wtdSales = dailySales.slice(-7).reduce((acc: number, v: number) => acc + v, 0);
  const lastWeekSales = dailySales.slice(-14, -7).reduce((acc: number, v: number) => acc + v, 0);
  const mtdSales = monthDaily.slice(0, currentDay).reduce((acc: number, v: number) => acc + v, 0);
  const lastMtdSales = lastMonthDaily
    .slice(0, currentDay)
    .reduce((acc: number, v: number) => acc + v, 0);
  const pct = (current: number, prev: number) => (prev ? ((current - prev) / prev) * 100 : 0);
  const dayVsYesterday = pct(todaySales, yesterdaySales);
  const dayVsLastWeek = pct(todaySales, sameTimeLastWeekSales);
  const wtdVsLastWeek = pct(wtdSales, lastWeekSales);
  const mtdVsLastMonth = pct(mtdSales, lastMtdSales);
  const ytdVsLastYear = pct(ytdSales, lastYearYtdSales);

  const dailyLabels = useMemo<string[]>(() => {
    const days = reportData?.data?.dailySales || [];
    if (days.length > 0) {
      return days.map((row: any) => {
        const d = new Date(row.day || row.dayKey || row.date || new Date());
        return `${d.getDate()}`;
      });
    }
    return [];
  }, [reportData?.data?.dailySales]);
  const weeklyLabels = useMemo<string[]>(() => {
    const weeks = reportData?.data?.weeklySales || [];
    if (weeks.length > 0) {
      return weeks.map((row: any) => {
        const d = new Date(row.weekStart || row.week || row.date || new Date());
        return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
      });
    }
    return [];
  }, [reportData?.data?.weeklySales]);
  const monthlyLabels = useMemo<string[]>(() => {
    const months = reportData?.data?.monthlySales || [];
    if (months.length > 0) {
      let prevYear: string | null = null;
      return months.map((row: any, idx: number) => {
        const key = String(row.monthKey || "");
        const [y, m] = key.split("-");
        if (!y || !m) return key;
        const d = new Date(Number(y), Number(m) - 1, 1);
        const monthLabel = d.toLocaleDateString(undefined, { month: "short" });
        const yearLabel = String(y).slice(2);
        const showYear = idx === 0 || prevYear !== y;
        prevYear = y;
        return showYear ? `'${yearLabel} ${monthLabel}` : monthLabel;
      });
    }
    return [];
  }, [reportData?.data?.monthlySales]);
  const mtdSliceStart = Math.max(currentDay - 10, 0);
  const mtdDailySlice = monthDaily.slice(mtdSliceStart, currentDay);
  const lastMtdDailySlice = lastMonthDaily.slice(mtdSliceStart, currentDay);
  const mtdLabels = mtdDailySlice.map((_: number, idx: number) => `${mtdSliceStart + idx + 1}`);

  const insights: InsightItem[] = [
    {
      icon: "trending-up",
      text: `Daily pace is ${Math.abs(dayDelta).toFixed(1)}% ${dayDelta >= 0 ? "ahead" : "behind"} of yesterday.`,
      tone: dayDelta >= 0 ? c.success : c.warning,
    },
    {
      icon: "activity",
      text: `This week is ${Math.abs(weekDelta).toFixed(1)}% ${weekDelta >= 0 ? "above" : "below"} the 8-week average.`,
      tone: weekDelta >= 0 ? c.success : c.warning,
    },
    {
      icon: "award",
      text: `Best day in the last two weeks was day ${bestDayIndex + 1} with ${formatCurrencyCompact(Math.max(...dailySales))}.`,
      tone: c.accent,
    },
    {
      icon: "calendar",
      text: `Monthly sales are ${formatCurrencyCompact(monthSales)} (data through today).`,
      tone: c.info,
    },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={[styles.header, { backgroundColor: c.surface, borderBottomColor: c.border }]}>
        <View style={styles.headerLeft}>
          <Text style={[styles.headerTitle, { color: c.text }]}>Reports</Text>
          <Text style={[styles.headerSubtitle, { color: c.muted }]}>
            {reportData?.asOf
              ? `As of ${new Date(reportData.asOf).toLocaleString()}`
              : "Live sales snapshot"}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <View style={[styles.scopeToggle, { borderColor: c.border, backgroundColor: c.surface2 }]}>
            <Pressable
              onPress={() => setScope("my")}
              style={[
                styles.scopeOption,
                scope === "my" && { backgroundColor: c.surface, borderColor: c.border },
              ]}
            >
              <Text style={[styles.scopeText, { color: scope === "my" ? c.text : c.muted }]}>
                My
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setScope("store")}
              style={[
                styles.scopeOption,
                scope === "store" && { backgroundColor: c.surface, borderColor: c.border },
              ]}
            >
              <Text style={[styles.scopeText, { color: scope === "store" ? c.text : c.muted }]}>
                Store
              </Text>
            </Pressable>
          </View>
          <Pressable
            onPress={() => setShowDatePicker(true)}
            style={[styles.headerButton, { backgroundColor: c.surface2, borderColor: c.border }]}
          >
            <Feather name="calendar" size={16} color={c.text} />
            <Text style={[styles.headerButtonText, { color: c.text }]}>
              {reportDateLabel}
            </Text>
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <SummaryCard
          colors={c}
          styles={styles}
          summary={summaryData}
          summaryMeta={{ asOf: reportData?.asOf }}
          refreshing={loading}
          onRefresh={loadReport}
          onSeeAll={undefined}
          round0={(value: number) => Math.round(Number(value || 0))}
          onTopItemPress={() => {}}
          showTopItems={false}
        />

        <View style={styles.perfSection}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: c.text }]}>Performance Intelligence</Text>
            <Text style={[styles.sectionMeta, { color: c.muted }]}>Targets vs prior</Text>
          </View>
          <View style={styles.perfGrid}>
            <View style={[styles.perfCard, { borderColor: c.border }]}>
              <Text style={[styles.perfLabel, { color: c.muted }]}>Today vs Yesterday</Text>
              <Text style={[styles.perfValue, { color: c.text }]}>{formatCurrencyCompact(todaySales)}</Text>
              <View style={styles.perfRow}>
                <View style={[styles.perfPill, { backgroundColor: hexToRGBA(dayVsYesterday >= 0 ? c.success : c.warning, 0.14) }]}>
                  <Feather name={dayVsYesterday >= 0 ? "arrow-up-right" : "arrow-down-right"} size={12} color={dayVsYesterday >= 0 ? c.success : c.warning} />
                  <Text style={[styles.perfPillText, { color: dayVsYesterday >= 0 ? c.success : c.warning }]}>
                    {Math.abs(dayVsYesterday).toFixed(1)}%
                  </Text>
                </View>
                <Text style={[styles.perfSubtle, { color: c.muted }]}>Yesterday</Text>
              </View>
              <Text style={[styles.perfFootnote, { color: c.muted }]}>
                Same time last week: {formatCurrencyCompact(sameTimeLastWeekSales)} ({dayVsLastWeek >= 0 ? "+" : "-"}{Math.abs(dayVsLastWeek).toFixed(1)}%)
              </Text>
            </View>

            <View style={[styles.perfCard, { borderColor: c.border }]}>
              <Text style={[styles.perfLabel, { color: c.muted }]}>Week to Date</Text>
              <Text style={[styles.perfValue, { color: c.text }]}>{formatCurrencyCompact(wtdSales)}</Text>
              <View style={styles.perfRow}>
                <View style={[styles.perfPill, { backgroundColor: hexToRGBA(wtdVsLastWeek >= 0 ? c.success : c.warning, 0.14) }]}>
                  <Feather name={wtdVsLastWeek >= 0 ? "arrow-up-right" : "arrow-down-right"} size={12} color={wtdVsLastWeek >= 0 ? c.success : c.warning} />
                  <Text style={[styles.perfPillText, { color: wtdVsLastWeek >= 0 ? c.success : c.warning }]}>
                    {Math.abs(wtdVsLastWeek).toFixed(1)}%
                  </Text>
                </View>
                <Text style={[styles.perfSubtle, { color: c.muted }]}>vs last week</Text>
              </View>
              <Text style={[styles.perfFootnote, { color: c.muted }]}>
                Target: beat last week {formatCurrencyCompact(lastWeekSales)}
              </Text>
            </View>

            <View style={[styles.perfCard, { borderColor: c.border }]}>
              <Text style={[styles.perfLabel, { color: c.muted }]}>Month to Date</Text>
              <Text style={[styles.perfValue, { color: c.text }]}>{formatCurrencyCompact(mtdSales)}</Text>
              <View style={styles.perfRow}>
                <View style={[styles.perfPill, { backgroundColor: hexToRGBA(mtdVsLastMonth >= 0 ? c.success : c.warning, 0.14) }]}>
                  <Feather name={mtdVsLastMonth >= 0 ? "arrow-up-right" : "arrow-down-right"} size={12} color={mtdVsLastMonth >= 0 ? c.success : c.warning} />
                  <Text style={[styles.perfPillText, { color: mtdVsLastMonth >= 0 ? c.success : c.warning }]}>
                    {Math.abs(mtdVsLastMonth).toFixed(1)}%
                  </Text>
                </View>
                <Text style={[styles.perfSubtle, { color: c.muted }]}>vs last MTD</Text>
              </View>
              <Text style={[styles.perfFootnote, { color: c.muted }]}>
                Through today ({currentDay} days)
              </Text>
            </View>

            <View style={[styles.perfCard, { borderColor: c.border }]}>
              <Text style={[styles.perfLabel, { color: c.muted }]}>Year to Date</Text>
              <Text style={[styles.perfValue, { color: c.text }]}>{formatCurrencyCompact(ytdSales)}</Text>
              <View style={styles.perfRow}>
                <View style={[styles.perfPill, { backgroundColor: hexToRGBA(ytdVsLastYear >= 0 ? c.success : c.warning, 0.14) }]}>
                  <Feather name={ytdVsLastYear >= 0 ? "arrow-up-right" : "arrow-down-right"} size={12} color={ytdVsLastYear >= 0 ? c.success : c.warning} />
                  <Text style={[styles.perfPillText, { color: ytdVsLastYear >= 0 ? c.success : c.warning }]}>
                    {Math.abs(ytdVsLastYear).toFixed(1)}%
                  </Text>
                </View>
                <Text style={[styles.perfSubtle, { color: c.muted }]}>vs last year</Text>
              </View>
              <Text style={[styles.perfFootnote, { color: c.muted }]}>Through today</Text>
            </View>
          </View>
        </View>

        {dailySales.length >= 2 && (
          <View style={[styles.chartCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: c.text }]}>Daily Trend</Text>
              <Text style={[styles.sectionMeta, { color: c.muted }]}>Last 14 days</Text>
            </View>
            <SmoothLineChart
              data={dailySales}
              lineColor={c.accent}
              textColor={c.muted}
              chartWidth={chartInnerWidth}
              height={chartHeight}
            />
            <View style={styles.chartLabels}>
              {dailyLabels.map((label: string, index: number) => (
                <Text key={`${label}-${index}`} style={[styles.chartLabel, { color: c.muted }]}>
                  {label}
                </Text>
              ))}
            </View>
          </View>
        )}

        {mtdDailySlice.length >= 2 && (
          <View style={[styles.chartCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: c.text }]}>MTD Daily Trend</Text>
              <Text style={[styles.sectionMeta, { color: c.muted }]}>This month vs last month</Text>
            </View>
            <SmoothLineChart
              data={mtdDailySlice}
              secondaryData={lastMtdDailySlice.length ? lastMtdDailySlice : undefined}
              lineColor={c.info}
              secondaryColor={hexToRGBA(c.muted, 0.7)}
              textColor={c.muted}
              chartWidth={chartInnerWidth}
              height={chartHeight}
            />
            <View style={styles.legendRow}>
              <View style={[styles.legendDot, { backgroundColor: c.info }]} />
              <Text style={[styles.legendText, { color: c.text }]}>This month</Text>
              {lastMtdDailySlice.length > 0 && (
                <>
                  <View style={[styles.legendDot, { backgroundColor: hexToRGBA(c.muted, 0.7) }]} />
                  <Text style={[styles.legendText, { color: c.muted }]}>Last month (same days)</Text>
                </>
              )}
            </View>
            <View style={styles.chartLabels}>
              {mtdLabels.map((label: string, index: number) => (
                <Text key={`${label}-${index}`} style={[styles.chartLabel, { color: c.muted }]}>
                  {label}
                </Text>
              ))}
            </View>
          </View>
        )}

        {weeklySales.length > 0 && (
          <View style={[styles.chartCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: c.text }]}>Weekly Sales</Text>
              <Text style={[styles.sectionMeta, { color: c.muted }]}>Last 8 weeks</Text>
            </View>
            <BarChart
              data={weeklySales}
              labels={weeklyLabels}
              barColor={c.info}
              textColor={c.muted}
              height={chartHeight}
            />
          </View>
        )}

        {monthlySales.length > 0 && (
          <View style={[styles.chartCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: c.text }]}>Monthly Sales</Text>
              <Text style={[styles.sectionMeta, { color: c.muted }]}>Through today</Text>
            </View>
            <BarChart
              data={monthlySales}
              labels={monthlyLabels}
              barColor={c.success}
              textColor={c.muted}
              height={chartHeight}
              compact
              rotateLabels
            />
          </View>
        )}

        {ytdTrend.length >= 2 && (
          <View style={[styles.chartCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: c.text }]}>YTD Trend</Text>
              <Text style={[styles.sectionMeta, { color: c.muted }]}>Cumulative by month</Text>
            </View>
            <SmoothLineChart
              data={ytdTrend}
              lineColor={c.success}
              textColor={c.muted}
              chartWidth={chartInnerWidth}
              height={chartHeight}
            />
            <View style={styles.chartLabels}>
              {monthlyLabels.map((label: string, index: number) => (
                <Text
                  key={`${label}-${index}`}
                  style={[styles.chartLabel, styles.chartLabelVertical, { color: c.muted }]}
                >
                  {label}
                </Text>
              ))}
            </View>
          </View>
        )}

        <View style={[styles.chartCard, { backgroundColor: c.surface, borderColor: c.border }]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: c.text }]}>Year to Date</Text>
            <Text style={[styles.sectionMeta, { color: c.muted }]}>Through yesterday</Text>
          </View>
          <View style={styles.ytdRow}>
            <View style={styles.ytdBlock}>
              <Text style={[styles.ytdLabel, { color: c.muted }]}>This Year</Text>
              <Text style={[styles.ytdValue, { color: c.text }]}>{formatCurrencyCompact(ytdSales)}</Text>
            </View>
            <View style={styles.ytdBlock}>
              <Text style={[styles.ytdLabel, { color: c.muted }]}>Last Year</Text>
              <Text style={[styles.ytdValue, { color: c.text }]}>{formatCurrencyCompact(lastYearYtdSales)}</Text>
            </View>
            <View style={[styles.ytdPill, { backgroundColor: hexToRGBA(ytdDelta >= 0 ? c.success : c.warning, 0.16) }]}>
              <Feather name={ytdDelta >= 0 ? "arrow-up-right" : "arrow-down-right"} size={14} color={ytdDelta >= 0 ? c.success : c.warning} />
              <Text style={[styles.ytdPillText, { color: ytdDelta >= 0 ? c.success : c.warning }]}>
                {Math.abs(ytdDelta).toFixed(1)}%
              </Text>
            </View>
          </View>
          <View style={styles.ytdBars}>
            <View style={[styles.ytdBarTrack, { backgroundColor: hexToRGBA(c.accent, 0.12) }]}>
              <View style={[styles.ytdBarFill, { width: "100%", backgroundColor: c.accent }]} />
            </View>
            <View style={[styles.ytdBarTrack, { backgroundColor: hexToRGBA(c.muted, 0.12) }]}>
              <View style={[styles.ytdBarFill, { width: `${Math.min((lastYearYtdSales / ytdSales) * 100, 100)}%`, backgroundColor: c.muted }]} />
            </View>
          </View>
        </View>

        <View style={styles.twoColumnRow}>
          <View style={[styles.listCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: c.text }]}>Top Customers</Text>
              <Text style={[styles.sectionMeta, { color: c.muted }]}>Today</Text>
            </View>
            {topCustomers.map((item: TopCustomer, idx: number) => (
              <View
                key={`${item.name}-${idx}`}
                style={[
                  styles.listRow,
                  idx < topCustomers.length - 1 && { borderBottomColor: c.border, borderBottomWidth: 1 },
                ]}
              >
                <View>
                  <Text style={[styles.listTitle, { color: c.text }]}>{item.name}</Text>
                  <Text style={[styles.listMeta, { color: c.muted }]}>{item.count} sales</Text>
                </View>
                <Text style={[styles.listValue, { color: c.text }]}>
                  {formatCurrencyCompact(item.amount)}
                </Text>
              </View>
            ))}
          </View>

          <View style={[styles.listCard, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: c.text }]}>Best Sellers</Text>
              <Text style={[styles.sectionMeta, { color: c.muted }]}>Qty</Text>
            </View>
            {topItems.map((item: TopItem, idx: number) => (
              <View
                key={`${item.name}-${idx}`}
                style={[
                  styles.listRow,
                  idx < topItems.length - 1 && { borderBottomColor: c.border, borderBottomWidth: 1 },
                ]}
              >
                <View>
                  <Text style={[styles.listTitle, { color: c.text }]}>{item.name}</Text>
                  <Text style={[styles.listMeta, { color: c.muted }]}>Qty {item.qty}</Text>
                </View>
                <Text style={[styles.listValue, { color: c.text }]}>
                  {formatCurrencyCompact(item.amount)}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View style={[styles.listCard, { backgroundColor: c.surface, borderColor: c.border, marginTop: 16 }]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: c.text }]}>Actionable Insights</Text>
            <Text style={[styles.sectionMeta, { color: c.muted }]}>Field focus</Text>
          </View>
          {insights.map((item: InsightItem, idx: number) => (
            <View
              key={`${item.text}-${idx}`}
              style={[
                styles.insightRow,
                idx < insights.length - 1 && { borderBottomColor: c.border, borderBottomWidth: 1 },
              ]}
            >
              <View style={[styles.insightIcon, { backgroundColor: hexToRGBA(item.tone, 0.12) }]}>
                <Feather name={item.icon as any} size={16} color={item.tone} />
              </View>
              <Text style={[styles.insightText, { color: c.text }]}>{item.text}</Text>
            </View>
          ))}
        </View>

        <View style={[styles.actionCard, { backgroundColor: hexToRGBA(c.info, 0.12) }]}>
          <View style={styles.actionLeft}>
            <Feather name="download" size={20} color={c.info} />
            <View>
              <Text style={[styles.actionTitle, { color: c.text }]}>Export report</Text>
              <Text style={[styles.actionSubtitle, { color: c.muted }]}>
                PDF or CSV for this range
              </Text>
            </View>
          </View>
          <Pressable style={[styles.actionButton, { backgroundColor: c.info }]}>
            <Text style={[styles.actionButtonText, { color: c.infoText || "#fff" }]}>Export</Text>
          </Pressable>
        </View>
      </ScrollView>
      <DatePickerModal
        visible={showDatePicker}
        date={reportDate}
        maxDate={new Date()}
        onConfirm={(selectedDate) => {
          setShowDatePicker(false);
          setReportDate(selectedDate);
          setHasReportCache(null);
        }}
        onCancel={() => setShowDatePicker(false)}
        colors={c}
      />
    </SafeAreaView>
  );
};

// BarChart moved to components/charts/BarChart

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerLeft: {
    gap: 4,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  headerTitle: {
    fontSize: typeScale.display.fontSize,
    fontWeight: "900",
  },
  headerSubtitle: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: "600",
  },
  headerButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  scopeToggle: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    padding: 2,
    gap: 2,
  },
  scopeOption: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "transparent",
  },
  scopeText: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: "800",
  },
  headerButtonText: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: "700",
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  statsCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
  },
  statsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  summaryActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  summarySeeAll: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  iconButton: {
    padding: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  statsTitle: {
    fontSize: typeScale.titleSm.fontSize,
    fontWeight: "900",
  },
  statsMeta: {
    fontSize: typeScale.caption.fontSize,
    marginTop: 4,
  },
  statsGrid: {
    flexDirection: "row",
    alignItems: "center",
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statValue: {
    fontSize: typeScale.headline.fontSize,
    fontWeight: "900",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: "600",
  },
  statDivider: {
    width: 1,
    height: 36,
  },
  topItems: {
    gap: 8,
    marginTop: 12,
  },
  topProduct: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  topProductRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    minWidth: 0,
  },
  topProductQty: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: "800",
    marginLeft: 12,
    flexShrink: 0,
  },
  topProductText: {
    fontSize: typeScale.bodySm.fontSize,
    fontWeight: "700",
    flex: 1,
  },
  perfSection: {
    marginTop: 16,
    gap: 12,
  },
  perfGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  perfCard: {
    width: (width - 56) / 2,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  perfLabel: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: "700",
  },
  perfValue: {
    fontSize: typeScale.titleSm.fontSize,
    fontWeight: "900",
  },
  perfRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  perfPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  perfPillText: {
    fontSize: typeScale.captionSm.fontSize,
    fontWeight: "800",
  },
  perfSubtle: {
    fontSize: typeScale.captionSm.fontSize,
    fontWeight: "600",
  },
  perfFootnote: {
    fontSize: typeScale.captionSm.fontSize,
  },
  chartCard: {
    marginTop: 16,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontSize: typeScale.titleSm.fontSize,
    fontWeight: "900",
  },
  sectionMeta: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: "600",
  },
  chartLabels: {
    marginTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  legendRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: typeScale.captionSm.fontSize,
    fontWeight: "600",
    marginRight: 10,
  },
  chartLabel: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: "600",
  },
  chartLabelVertical: {
    transform: [{ rotate: "-90deg" }],
    width: 30,
    textAlign: "right",
  },
  twoColumnRow: {
    marginTop: 16,
    gap: 12,
  },
  listCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  listRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
  },
  listTitle: {
    fontSize: typeScale.body.fontSize,
    fontWeight: "700",
  },
  listMeta: {
    fontSize: typeScale.caption.fontSize,
  },
  listValue: {
    fontSize: typeScale.body.fontSize,
    fontWeight: "900",
  },
  ytdRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flexWrap: "wrap",
  },
  ytdBlock: {
    minWidth: 140,
  },
  ytdLabel: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: "700",
  },
  ytdValue: {
    fontSize: typeScale.titleSm.fontSize,
    fontWeight: "900",
  },
  ytdPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  ytdPillText: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: "800",
  },
  ytdBars: {
    marginTop: 12,
    gap: 8,
  },
  ytdBarTrack: {
    height: 10,
    borderRadius: 999,
    overflow: "hidden",
  },
  ytdBarFill: {
    height: "100%",
    borderRadius: 999,
  },
  insightRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  insightIcon: {
    width: 32,
    height: 32,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  insightText: {
    flex: 1,
    fontSize: typeScale.body.fontSize,
    fontWeight: "600",
  },
  actionCard: {
    marginTop: 16,
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  actionLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  actionTitle: {
    fontSize: typeScale.body.fontSize,
    fontWeight: "800",
  },
  actionSubtitle: {
    fontSize: typeScale.caption.fontSize,
  },
  actionButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  actionButtonText: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: "800",
  },
});

export default ReportsScreen;

