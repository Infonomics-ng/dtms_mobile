import React from "react";
import { View, Text, StyleSheet } from "react-native";

type BarChartProps = {
  data: number[];
  labels: string[];
  barColor: string;
  textColor: string;
  height?: number;
  compact?: boolean;
  rotateLabels?: boolean;
};

const BarChart: React.FC<BarChartProps> = ({
  data,
  labels,
  barColor,
  textColor,
  height = 160,
  compact,
  rotateLabels,
}) => {
  const max = Math.max(...data, 1);
  const barWidth = compact ? 10 : 14;

  return (
    <View>
      <View style={[styles.barStage, { height }]}>
        {data.map((value, index) => {
          const barHeight = (value / max) * height;
          return (
            <View key={`${value}-${index}`} style={styles.barItem}>
              <View
                style={[
                  styles.bar,
                  {
                    height: barHeight,
                    width: barWidth,
                    backgroundColor: barColor,
                    opacity: index === data.length - 1 ? 1 : 0.72,
                  },
                ]}
              />
            </View>
          );
        })}
      </View>
      <View style={[styles.chartLabels, rotateLabels && styles.chartLabelsVertical]}>
        {labels.map((label, index) => (
          <Text
            key={`${label}-${index}`}
            style={[
              styles.chartLabel,
              rotateLabels && styles.chartLabelVertical,
              { color: textColor },
            ]}
          >
            {label}
          </Text>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  barStage: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  barItem: {
    flex: 1,
    alignItems: "center",
  },
  bar: {
    borderRadius: 8,
  },
  chartLabels: {
    marginTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  chartLabel: {
    fontSize: 12,
    fontWeight: "600",
  },
  chartLabelsVertical: {
    justifyContent: "space-between",
  },
  chartLabelVertical: {
    transform: [{ rotate: "-90deg" }],
    width: 30,
    textAlign: "right",
  },
});

export default BarChart;
