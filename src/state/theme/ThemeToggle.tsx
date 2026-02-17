// src/components/ThemeToggle.tsx
import React, { useCallback } from "react";
import { Pressable, ViewStyle, StyleProp } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../context/ThemeProvider";
import * as Haptics from "expo-haptics";

type ThemeToggleProps = {
  size?: number;

  withHaptic?: boolean;
  hapticStyle?: Haptics.ImpactFeedbackStyle;
  style?: StyleProp<ViewStyle>;
  hitSlop?: number;
};

export function ThemeToggle({
  size = 42,
  withHaptic = true,
  hapticStyle = Haptics.ImpactFeedbackStyle.Light,
  style,
  hitSlop = 10,
}: ThemeToggleProps) {
  const { theme, mode, toggleMode } = useAppTheme();
  const c = theme.colors;

  const onPress = useCallback(async () => {
    if (withHaptic) {
      try {
        await Haptics.impactAsync(hapticStyle);
      } catch {}
    }
    toggleMode();
  }, [withHaptic, hapticStyle, toggleMode]);

   // Keep shadows minimal; let screen control zIndex/elevation if needed
  return (
    <Pressable
      hitSlop={hitSlop}
      onPress={onPress}
      style={({ pressed }) => [
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: c.surface,
          justifyContent: "center",
          alignItems: "center",
          borderWidth: 1,
          borderColor: c.border,
          opacity: pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.96 : 1 }],
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: mode === "dark" ? 0 : 0.1,
          shadowRadius: 4,
          elevation: 2,
        },
        style as any,
      ]}
      accessibilityRole="button"
      accessibilityLabel="Toggle theme"
    >
      <Ionicons
        name={mode === "dark" ? "sunny-outline" : "moon-outline"}
        size={Math.round(size * 0.5)}
        color={c.text}
      />
    </Pressable>
  );
}
