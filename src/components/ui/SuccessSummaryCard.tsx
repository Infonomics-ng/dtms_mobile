import React from "react";
import { View, Text } from "react-native";
import { typeScale } from "../../styles/typeScale";
import { useAppTheme } from "../../context/ThemeProvider";
import { hexToRGBA } from "../../utils/colors";

type SuccessSummaryCardProps = {
  title: string;

  subtitle?: string;
};

export function SuccessSummaryCard({ title, subtitle }: SuccessSummaryCardProps) {
  const { theme } = useAppTheme();
  const c = theme.colors;
  return (
    <View style={{ padding: 16, borderRadius: 14, backgroundColor: hexToRGBA(c.success, 0.12) }}>
      <Text style={{ fontSize: typeScale.title.fontSize, fontWeight: "900", color: c.text }}>{title}</Text>
      {subtitle ? (
        <Text style={{ marginTop: 6, color: c.muted }}>{subtitle}</Text>
      ) : null}
    </View>
  );
}
