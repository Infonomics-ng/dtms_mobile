/* src/screens/RequestsScreen.tsx*/
import React from "react";
import { View, Text } from "react-native";
import { typeScale } from "../styles/typeScale";

export default function RequestsScreen() {
  return (
    <View style={{ flex: 1, padding: 16, gap: 10 }}>
      <Text style={{ fontSize: typeScale.title.fontSize, fontWeight: "900" }}>My Requests</Text>

      <View style={{ padding: 12, borderRadius: 12, backgroundColor: "#fafafa" }}>
        <Text>REQ-000456   ⏳ Pending</Text>
      </View>

      <View style={{ padding: 12, borderRadius: 12, backgroundColor: "#fafafa" }}>
        <Text>REQ-000455   ✔ Converted</Text>
      </View>
    </View>
  );

}
