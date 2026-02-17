import { useMemo } from "react";
import type { ColorValue } from "react-native";
import { useAppTheme } from "../../context/ThemeProvider";

export function useGradientColors(): readonly [ColorValue, ColorValue] {
  const { theme, mode } = useAppTheme();

  const c = theme.colors;

  return useMemo(() => {
    if (mode === "dark") {
      return [c.bg, (c.surface2 as ColorValue) ?? "#111827"] as const;
    }
    return [c.bg, (c.yellow?.[50] as ColorValue) ?? "#FFFBEB"] as const;
  }, [mode, c.bg, c.surface2, c.yellow]);
}
