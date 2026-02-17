import React from "react";
import { Pressable, Text, StyleProp, ViewStyle, TextStyle } from "react-native";
import { useAppTheme } from "../../context/ThemeProvider";
import { typeScale } from "../../styles/typeScale";

type PrimaryButtonProps = {
  title: string;
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  backgroundColor?: string;
  borderColor?: string;
  textColor?: string;
  disabledBackgroundColor?: string;
  disabledBorderColor?: string;
  disabledTextColor?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
};

export function PrimaryButton({
  title,
  onPress,
  disabled = false,
  loading = false,
  backgroundColor,
  borderColor,
  textColor,
  disabledBackgroundColor,
  disabledBorderColor,
  disabledTextColor,
  style,
  textStyle,
}: PrimaryButtonProps) {
  const { theme } = useAppTheme();
  const c = theme.colors;
  const isDisabled = disabled || loading;

  const bg = isDisabled ? (disabledBackgroundColor ?? c.surface2) : (backgroundColor ?? c.yellow[500]);
  const brd = isDisabled ? (disabledBorderColor ?? c.border) : (borderColor ?? c.yellow[600] + "40");
  const txt = isDisabled ? (disabledTextColor ?? c.muted) : (textColor ?? c.accentText);

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        {
          backgroundColor: bg,
          paddingVertical: 16,
          borderRadius: 14,
          opacity: pressed ? 0.9 : 1,
          transform: [{ scale: pressed ? 0.99 : 1 }],
          borderWidth: 1,
          borderColor: brd,
        },
        style as any,
      ]}
    >
      <Text style={[{ textAlign: "center", fontWeight: "800", fontSize: typeScale.bodyLg.fontSize, color: txt }, textStyle]}>
        {loading ? "Processing..." : title}
      </Text>
    </Pressable>
  );
}
