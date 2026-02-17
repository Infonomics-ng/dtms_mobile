import { useCallback, useMemo, useState } from "react";
import { Dimensions } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useAppSettings } from "../../context/SettingsProvider";
import { fetchReportsDashboard } from "../../services/reportApi";

const { width } = Dimensions.get("window");
const chartInnerWidth = width - 64;
const miniChartWidth = (width - 92) / 2;

export const usePerformanceInsights = () => {
  const { defaultStore } = useAppSettings();
  const [reportData, setReportData] = useState<any>(null);

  const loadPerformance = useCallback(async () => {
    if (!defaultStore?.storecd || !defaultStore?.locationcd) return;
    const res = await fetchReportsDashboard({
      shopcd: defaultStore.storecd,
      locationcd: defaultStore.locationcd,
      asOfDate: new Date().toISOString().slice(0, 10),
      scope: "my",
    });
    if (res) {
      setReportData(res);
    }
  }, [defaultStore?.storecd, defaultStore?.locationcd]);

  useFocusEffect(
    useCallback(() => {
      loadPerformance();
    }, [loadPerformance])
  );

  const dailyTrend = useMemo(
    () => (reportData?.data?.dailySales || []).map((row: any) => Number(row.total || 0)),
    [reportData?.data?.dailySales]
  );
  const monthDaily = useMemo(
    () => (reportData?.data?.monthDaily || []).map((row: any) => Number(row.total || 0)),
    [reportData?.data?.monthDaily]
  );
  const lastMonthDaily = useMemo(
    () => (reportData?.data?.lastMonthDaily || []).map((row: any) => Number(row.total || 0)),
    [reportData?.data?.lastMonthDaily]
  );
  const ytdTrend = useMemo(() => {
    const monthly = (reportData?.data?.monthlySales || []).map((row: any) => Number(row.total || 0));
    return monthly.reduce((acc: number[], value: number) => {
      const prev = acc[acc.length - 1] || 0;
      acc.push(prev + value);
      return acc;
    }, []);
  }, [reportData?.data?.monthlySales]);
  const lastYtdTrend = useMemo(() => {
    const lastYearYtd = Number(reportData?.data?.lastYearYtdSales || 0);
    const months = Math.max(ytdTrend.length, 1);
    const avg = months ? lastYearYtd / months : 0;
    return Array.from({ length: months }, (_, idx) => avg * (idx + 1));
  }, [reportData?.data?.lastYearYtdSales, ytdTrend.length]);

  const currentDay = Math.min(Math.max(new Date().getDate(), 1), monthDaily.length);
  const todaySales = dailyTrend.length ? dailyTrend[dailyTrend.length - 1] : 0;
  const yesterdaySales = dailyTrend.length > 1 ? dailyTrend[dailyTrend.length - 2] : todaySales;
  const sameTimeLastWeekSales = dailyTrend.length > 7 ? dailyTrend[dailyTrend.length - 8] : yesterdaySales;
  const bestDayInMonth = monthDaily.length ? Math.max(...monthDaily) : 0;
  const wtdSales = dailyTrend.slice(-7).reduce((acc: number, v: number) => acc + v, 0);
  const lastWeekSales = dailyTrend.slice(-14, -7).reduce((acc: number, v: number) => acc + v, 0);
  const mtdSales = monthDaily.slice(0, currentDay).reduce((acc: number, v: number) => acc + v, 0);
  const lastMtdSales = lastMonthDaily.slice(0, currentDay).reduce((acc: number, v: number) => acc + v, 0);
  const ytdSales = Number(reportData?.data?.ytdSales || 0);
  const lastYtdSales = Number(reportData?.data?.lastYearYtdSales || 0);
  const pct = (current: number, prev: number) => (prev ? ((current - prev) / prev) * 100 : 0);
  const dayVsYesterday = pct(todaySales, yesterdaySales);
  const dayVsLastWeek = pct(todaySales, sameTimeLastWeekSales);
  const wtdVsLastWeek = pct(wtdSales, lastWeekSales);
  const mtdVsLastMonth = pct(mtdSales, lastMtdSales);
  const ytdVsLastYear = pct(ytdSales, lastYtdSales);

  return {
    chartInnerWidth,
    miniChartWidth,
    dailyTrend,
    monthDaily,
    ytdTrend,
    lastYtdTrend,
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
    refreshPerformance: loadPerformance,
  };
};
