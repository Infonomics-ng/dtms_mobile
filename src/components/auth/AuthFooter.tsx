import React from "react";
import { View, Text } from "react-native";
import { useAppTheme } from "../../context/ThemeProvider";
import { typeScale } from "../../styles/typeScale";

type AuthFooterProps = {
  line1: string;
  line2?: string;
};

export function AuthFooter({ line1, line2 }: AuthFooterProps) {
  const { theme } = useAppTheme();
  const c = theme.colors;

  return (
    <View style={{ marginTop: 32, alignItems: "center" }}>
      <Text style={{ fontSize: typeScale.captionSm.fontSize, color: c.muted, fontWeight: "500", textAlign: "center" }}>
        {line1}
      </Text>
      {line2 ? (
        <Text style={{ marginTop: 8, fontSize: typeScale.tiny.fontSize, color: c.muted + "AA", textAlign: "center" }}>
          {line2}
        </Text>
      ) : null}
    </View>
  );
}
