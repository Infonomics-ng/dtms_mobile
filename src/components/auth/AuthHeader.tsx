import React from "react";
import { View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "../../context/ThemeProvider";
import { typeScale } from "../../styles/typeScale";

type AuthHeaderProps = {
  title: string;

  subtitle?: React.ReactNode;
  onBack: () => void;
  rightSlot?: React.ReactNode;
};

export function AuthHeader({ title, subtitle, onBack, rightSlot }: AuthHeaderProps) {
  const { theme } = useAppTheme();
  const c = theme.colors;

  return (
    <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 28 }}>
      <Pressable
        onPress={onBack}
        style={{
          width: 42,
          height: 42,
          borderRadius: 21,
          backgroundColor: c.surface,
          justifyContent: "center",
          alignItems: "center",
          borderWidth: 1,
          borderColor: c.border,
          marginRight: 16,
        }}
      >
        <Ionicons name="chevron-back" size={20} color={c.text} />
      </Pressable>

      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: typeScale.headlineLg.fontSize, fontWeight: "900", color: c.text }}>{title}</Text>
        {subtitle ? (
          <Text style={{ marginTop: 4, fontSize: typeScale.bodySm.fontSize, color: c.muted }}>{subtitle}</Text>
        ) : null}
      </View>

      {rightSlot ?? null}
    </View>
  );
}
