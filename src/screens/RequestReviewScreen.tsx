import React, { useState } from "react";
import { View, Text, TextInput } from "react-native";
import { PrimaryButton } from "../components/ui/PrimaryButton";
import { useRoute, useNavigation } from "@react-navigation/native";
import { typeScale } from "../styles/typeScale";

export default function RequestReviewScreen() {
  const navigation = useNavigation<any>();

  const route = useRoute<any>();
  const picked = route.params?.picked ?? [];
  const [notes, setNotes] = useState("");

  const submit = () => {
    /* placeholder: backend later (queue + sync) */
    const refNo = `REQ-${String(Math.floor(Math.random() * 900000) + 100000)}`;
    navigation.replace("RequestSuccess", { refNo });
  };

  return (
    <View style={{ flex: 1, padding: 16, gap: 12 }}>
      <Text style={{ fontSize: typeScale.titleSm.fontSize, fontWeight: "800" }}>Items</Text>

      <View style={{ padding: 12, borderRadius: 12, backgroundColor: "#fafafa", gap: 8 }}>
        {picked.map((x: any) => (
          <Text key={x.itemcd}>
            {x.itemname} — Qty: {x.qty}
          </Text>
        ))}
      </View>

      <Text style={{ fontSize: typeScale.body.fontSize, fontWeight: "700" }}>Notes (optional)</Text>
      <TextInput
        value={notes}
        onChangeText={setNotes}
        placeholder="e.g. deliver tomorrow morning"
        style={{ padding: 12, borderRadius: 12, backgroundColor: "#f2f2f2" }}
      />

      <PrimaryButton
        title="Submit Request"
        onPress={submit}
        backgroundColor="#111"
        borderColor="#111"
        textColor="#fff"
      />
    </View>
  );
}
