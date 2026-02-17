import React, { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

type DatePickerModalProps = {
  visible: boolean;
  date: Date;
  minDate?: Date;
  maxDate?: Date;
  onConfirm: (date: Date) => void;
  onCancel: () => void;
  colors: {
    text: string;
    muted: string;
    surface: string;
    surface2: string;
    border: string;
    accent: string;
    accentTextStrong?: string;
    bg: string;
  };
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const getContrastingText = (hexColor: string, light = "#FFFFFF", dark = "#111111") => {
  const hex = hexColor.replace("#", "").trim();
  if (hex.length !== 6) return light;
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? dark : light;
};

const clampDate = (value: Date, min?: Date, max?: Date) => {
  let next = value;
  if (min && next < min) next = new Date(min);
  if (max && next > max) next = new Date(max);
  return next;
};

const daysInMonth = (year: number, monthIndex: number) =>
  new Date(year, monthIndex + 1, 0).getDate();

const DatePickerModal: React.FC<DatePickerModalProps> = ({
  visible,
  date,
  minDate,
  maxDate,
  onConfirm,
  onCancel,
  colors: c,
}) => {
  const [temp, setTemp] = useState(date);

  useEffect(() => {
    if (visible) {
      setTemp(date);
    }
  }, [visible, date]);

  const years = useMemo(() => {
    const maxY = (maxDate ?? new Date()).getFullYear();
    const minY = (minDate ?? new Date(maxY - 5, 0, 1)).getFullYear();
    const list: number[] = [];
    for (let y = maxY; y >= minY; y -= 1) list.push(y);
    return list;
  }, [minDate, maxDate]);

  const selectedYear = temp.getFullYear();
  const selectedMonth = temp.getMonth();
  const selectedDay = temp.getDate();
  const monthDays = daysInMonth(selectedYear, selectedMonth);
  const okTextColor = c.accentTextStrong || getContrastingText(c.accent);

  const updateDate = (nextYear: number, nextMonth: number, nextDay: number) => {
    const safeDay = Math.min(nextDay, daysInMonth(nextYear, nextMonth));
    const next = new Date(nextYear, nextMonth, safeDay);
    setTemp(clampDate(next, minDate, maxDate));
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.overlay} onPress={onCancel}>
        <Pressable style={[styles.sheet, { backgroundColor: c.surface, borderColor: c.border }]} onPress={() => {}}>
          <Text style={[styles.title, { color: c.text }]}>Select date</Text>
          <View style={styles.columns}>
            <ScrollView style={styles.column} contentContainerStyle={styles.columnContent}>
              {Array.from({ length: monthDays }, (_, i) => i + 1).map((day) => (
                <Pressable
                  key={`day-${day}`}
                  onPress={() => updateDate(selectedYear, selectedMonth, day)}
                  style={[
                    styles.item,
                    day === selectedDay && { backgroundColor: c.surface2, borderColor: c.border },
                  ]}
                >
                  <Text style={[styles.itemText, { color: day === selectedDay ? c.text : c.muted }]}>
                    {String(day).padStart(2, "0")}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <ScrollView style={styles.column} contentContainerStyle={styles.columnContent}>
              {MONTHS.map((month, idx) => (
                <Pressable
                  key={`month-${month}`}
                  onPress={() => updateDate(selectedYear, idx, selectedDay)}
                  style={[
                    styles.item,
                    idx === selectedMonth && { backgroundColor: c.surface2, borderColor: c.border },
                  ]}
                >
                  <Text style={[styles.itemText, { color: idx === selectedMonth ? c.text : c.muted }]}>
                    {month}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <ScrollView style={styles.column} contentContainerStyle={styles.columnContent}>
              {years.map((year) => (
                <Pressable
                  key={`year-${year}`}
                  onPress={() => updateDate(year, selectedMonth, selectedDay)}
                  style={[
                    styles.item,
                    year === selectedYear && { backgroundColor: c.surface2, borderColor: c.border },
                  ]}
                >
                  <Text style={[styles.itemText, { color: year === selectedYear ? c.text : c.muted }]}>
                    {year}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
          <View style={styles.actions}>
            <Pressable style={[styles.actionBtn, { borderColor: c.border }]} onPress={onCancel}>
              <Text style={[styles.actionText, { color: c.muted }]}>Cancel</Text>
            </Pressable>
            <Pressable
              style={[styles.actionBtn, { backgroundColor: c.accent, borderColor: c.accent }]}
              onPress={() => onConfirm(clampDate(temp, minDate, maxDate))}
            >
              <Text style={[styles.actionText, { color: okTextColor }]}>OK</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    padding: 16,
  },
  sheet: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  title: {
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 12,
  },
  columns: {
    flexDirection: "row",
    gap: 10,
  },
  column: {
    flex: 1,
    maxHeight: 240,
  },
  columnContent: {
    gap: 6,
  },
  item: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "transparent",
    paddingVertical: 8,
    alignItems: "center",
  },
  itemText: {
    fontSize: 14,
    fontWeight: "700",
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 16,
  },
  actionBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  actionText: {
    fontSize: 14,
    fontWeight: "800",
  },
});

export default DatePickerModal;
