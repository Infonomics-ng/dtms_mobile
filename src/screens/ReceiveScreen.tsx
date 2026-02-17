import React, { useMemo, useState } from "react";
import { View, Text, Pressable, FlatList } from "react-native";
import { PrimaryButton } from "../components/ui/PrimaryButton";
import { useNavigation } from "@react-navigation/native";
import { typeScale } from "../styles/typeScale";
import { showMessage } from "../services/messageService";

type GRN = { grn_no: string; dealer: string; date: string };

const MOCK_GRNS: GRN[] = [
  { grn_no: "GRN-000123", dealer: "XYZ Distributors", date: "20 Jan 2026" },
  { grn_no: "GRN-000124", dealer: "XYZ Distributors", date: "21 Jan 2026" },
  { grn_no: "GRN-000125", dealer: "ABC Supplies", date: "22 Jan 2026" },
];

export default function ReceiveScreen() {
  const navigation = useNavigation<any>();
  const [selected, setSelected] = useState<Record<string, boolean>>({});

  const selectedNos = useMemo(() => Object.keys(selected).filter((k) => selected[k]), [selected]);

  const toggle = (no: string) => setSelected((p) => ({ ...p, [no]: !p[no] }));

  const receive = () => {
    if (selectedNos.length === 0) {
      showMessage({ title: "Select GRN", message: "Please select at least one GRN to receive." });
      return;
    }
    /* placeholder: queue + sync later */
    navigation.navigate("ReceiveSuccess", { grnNos: selectedNos });
  };

  const reject = () => {
    showMessage({ title: "Not available", message: "Reject is not available at this time." });
  };

  return (
    <View style={{ flex: 1, padding: 16 }}>
      <FlatList
        data={MOCK_GRNS}
        keyExtractor={(x) => x.grn_no}
        contentContainerStyle={{ paddingBottom: 90 }}
        renderItem={({ item }) => {
          const isOn = !!selected[item.grn_no];
          return (
            <Pressable
              onPress={() => toggle(item.grn_no)}
              style={{ padding: 12, borderRadius: 12, backgroundColor: "#fafafa", marginBottom: 10 }}
            >
              <Text style={{ fontSize: typeScale.bodyLg.fontSize, fontWeight: "900" }}>
                {isOn ? "☑" : "☐"} {item.grn_no}
              </Text>
              <Text style={{ color: "#666", marginTop: 4 }}>Dealer: {item.dealer}</Text>
              <Text style={{ color: "#666" }}>Date: {item.date}</Text>
            </Pressable>
          );
        }}
      />

      {/* sticky bar */}
      <View
        style={{
          position: "absolute",
          left: 16,
          right: 16,
          bottom: 16,
          flexDirection: "row",
          gap: 10,
        }}
      >
        <PrimaryButton
          title={`Receive Selected (${selectedNos.length})`}
          onPress={receive}
          backgroundColor="#111"
          borderColor="#111"
          textColor="#fff"
          style={{ flex: 1 }}
          textStyle={{ fontWeight: "900" }}
        />

        <PrimaryButton
          title="Reject"
          onPress={reject}
          backgroundColor="#eee"
          borderColor="#eee"
          textColor="#111"
          style={{ paddingHorizontal: 8 }}
          textStyle={{ fontWeight: "900" }}
        />
      </View>
    </View>
  );
}
