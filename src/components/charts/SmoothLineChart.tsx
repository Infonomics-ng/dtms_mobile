import React from "react";
import { View, StyleSheet } from "react-native";
import Svg, { Path } from "react-native-svg";
import { hexToRGBA } from "../../utils/colors";

type ChartPoint = { x: number; y: number };

const catmullRom = (p0: number, p1: number, p2: number, p3: number, t: number) => {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (
    (2 * p1) +
    (-p0 + p2) * t +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
    (-p0 + 3 * p1 - 3 * p2 + p3) * t3
  );
};

const buildSmoothPoints = (data: number[], width: number, height: number, min: number, max: number) => {
  const range = max - min || 1;
  const stepX = data.length > 1 ? width / (data.length - 1) : width;
  const basePoints: ChartPoint[] = data.map((value, index) => ({
    x: stepX * index,
    y: height - ((value - min) / range) * height,
  }));
  const smooth: ChartPoint[] = [];
  const samples = 8;

  for (let i = 0; i < basePoints.length - 1; i += 1) {
    const p0 = basePoints[i - 1] ?? basePoints[i];
    const p1 = basePoints[i];
    const p2 = basePoints[i + 1];
    const p3 = basePoints[i + 2] ?? p2;
    for (let s = 0; s <= samples; s += 1) {
      const t = s / samples;
      smooth.push({
        x: catmullRom(p0.x, p1.x, p2.x, p3.x, t),
        y: catmullRom(p0.y, p1.y, p2.y, p3.y, t),
      });
    }
  }

  return smooth.length ? smooth : basePoints;
};

const buildPath = (points: ChartPoint[]) => {
  if (!points.length) return "";
  const start = points[0];
  let d = `M ${start.x.toFixed(2)} ${start.y.toFixed(2)}`;
  for (let i = 1; i < points.length; i += 1) {
    const p = points[i];
    d += ` L ${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
  }
  return d;
};

type SmoothLineChartProps = {
  data: number[];
  lineColor: string;
  textColor: string;
  chartWidth: number;
  height: number;
  compact?: boolean;
  secondaryData?: number[];
  secondaryColor?: string;
};

const SmoothLineChart: React.FC<SmoothLineChartProps> = ({
  data,
  lineColor,
  textColor,
  chartWidth,
  height,
  compact,
  secondaryData,
  secondaryColor,
}) => {
  const innerWidth = Math.max(chartWidth, 1);
  const primary = data && data.length ? data : [0];
  const secondary = secondaryData && secondaryData.length ? secondaryData : [];
  const combined = secondary.length ? primary.concat(secondary) : primary;
  const max = Math.max(...combined);
  const min = Math.min(...combined, 0);
  const points = buildSmoothPoints(primary, innerWidth, height, min, max);
  const secondaryPoints = secondary.length
    ? buildSmoothPoints(secondary, innerWidth, height, min, max)
    : [];
  const gridColor = hexToRGBA(textColor, 0.18);
  const primaryPath = buildPath(points);
  const secondaryPath = buildPath(secondaryPoints);

  return (
    <View>
      {!compact && (
        <View style={[styles.chartGrid, { height }]}>
          <View style={[styles.gridLine, { backgroundColor: gridColor, opacity: 0.35 }]} />
          <View style={[styles.gridLine, { backgroundColor: gridColor, opacity: 0.6 }]} />
          <View style={[styles.gridLine, { backgroundColor: gridColor, opacity: 0.9 }]} />
        </View>
      )}
      <View style={[styles.chartStage, { width: innerWidth, height }]}>
        <Svg width={innerWidth} height={height}>
          {secondaryPath ? (
            <Path
              d={secondaryPath}
              fill="none"
              stroke={secondaryColor || hexToRGBA(lineColor, 0.5)}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}
          {primaryPath ? (
            <Path
              d={primaryPath}
              fill="none"
              stroke={lineColor}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}
        </Svg>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  chartGrid: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    justifyContent: "space-between",
    paddingHorizontal: 2,
  },
  gridLine: {
    height: 1,
  },
  chartStage: {
    position: "relative",
    overflow: "hidden",
    alignSelf: "center",
  },
});

export default SmoothLineChart;
