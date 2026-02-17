import React from "react";
import { View, StyleSheet } from "react-native";

type MiniBarChartProps = {
  data: number[];
  barColor: string;
  height?: number;
};

const MiniBarChart: React.FC<MiniBarChartProps> = ({ data, barColor, height = 80 }) => {
  const max = Math.max(...data, 1);
  return (
    <View style={[styles.barStage, { height }]}>
      {data.map((value, index) => {
        const barHeight = (value / max) * height;
        return (
          <View key={`${value}-${index}`} style={styles.barItem}>
            <View style={[styles.bar, { height: barHeight, width: 10, backgroundColor: barColor }]} />
          </View>
        );
      })}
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
    borderRadius: 6,
  },
});

export default MiniBarChart;
