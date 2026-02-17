// AuthGradientScreen.tsx
import React from "react";
import { View, KeyboardAvoidingView, Platform, StatusBar } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { useAppTheme } from "../../context/ThemeProvider";
import { useGradientColors } from "../../state/theme/ThemeUtils";

type Props = {
  children: React.ReactNode;
  contentStyle?: any;
  safeEdges?: Array<"top" | "bottom" | "left" | "right">;
};

export function AuthGradientScreen({
  children,
  contentStyle,
  safeEdges = ["top", "bottom"],
}: Props) {
  const { mode } = useAppTheme();
  const gradientColors = useGradientColors();
  const insets = useSafeAreaInsets();

  const statusBarBg = String(gradientColors[0] ?? (mode === "dark" ? "#000" : "#fff"));

  return (
    <LinearGradient colors={gradientColors} style={{ flex: 1 }}>
      <StatusBar
        translucent={false}
        barStyle={mode === "dark" ? "light-content" : "dark-content"}
        backgroundColor={statusBarBg}
      />

      <SafeAreaView edges={safeEdges} style={{ flex: 1, backgroundColor: "transparent" }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1 }}
        >
          <View
            style={[
              {
                flex: 1,
                paddingHorizontal: 22,
                paddingTop: safeEdges.includes("top") ? 0 : insets.top,
              },
              contentStyle,
            ]}
          >
            {children}
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}
