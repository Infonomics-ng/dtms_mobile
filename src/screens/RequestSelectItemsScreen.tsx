import React, { useMemo, useState } from "react";
import { View, Text, TextInput, Pressable, FlatList } from "react-native";
import { PrimaryButton } from "../components/ui/PrimaryButton";
import { useNavigation } from "@react-navigation/native";
import { typeScale } from "../styles/typeScale";

type Item = { itemcd: string; itemname: string; pack: string; rrp?: number };

const MOCK_ITEMS: Item[] = [
  { itemcd: "ITM001", itemname: "Item A", pack: "Pack 12", rrp: 3500 },
  { itemcd: "ITM002", itemname: "Item B", pack: "Pack 6" },
  { itemcd: "ITM003", itemname: "Item C", pack: "Pack 24", rrp: 1250 },
];

export default function RequestSelectItemsScreen() {
  const navigation = useNavigation<any>();
  const [q, setQ] = useState("");
  const [qty, setQty] = useState<Record<string, number>>({});

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return MOCK_ITEMS;
    return MOCK_ITEMS.filter(
      (x) => x.itemname.toLowerCase().includes(s) || x.itemcd.toLowerCase().includes(s)
    );
  }, [q]);

  const picked = useMemo(() => {
    return MOCK_ITEMS
      .map((x) => ({ itemcd: x.itemcd, itemname: x.itemname, qty: qty[x.itemcd] ?? 0 }))
      .filter((x) => x.qty > 0);
  }, [qty]);

  return (
    <View style={{ flex: 1, padding: 16, gap: 12 }}>
      <TextInput
        value={q}
        onChangeText={setQ}
        placeholder="Search items..."
        style={{ padding: 12, borderRadius: 12, backgroundColor: "#f2f2f2" }}
      />

      <FlatList
        data={filtered}
        keyExtractor={(x) => x.itemcd}
        renderItem={({ item }) => {
          const n = qty[item.itemcd] ?? 0;
          return (
            <View style={{ padding: 12, borderRadius: 12, backgroundColor: "#fafafa", marginBottom: 10 }}>
              <Text style={{ fontSize: typeScale.bodyLg.fontSize, fontWeight: "700" }}>
                {item.itemname} ({item.pack})
              </Text>
              <Text style={{ color: "#666", marginTop: 4 }}>RRP: {item.rrp ? `₦${item.rrp}` : "—"}</Text>

              <View style={{ flexDirection: "row", gap: 10, marginTop: 10, alignItems: "center" }}>
                <Pressable
                  onPress={() => setQty((p) => ({ ...p, [item.itemcd]: Math.max(0, (p[item.itemcd] ?? 0) - 1) }))}
                  style={{ padding: 10, borderRadius: 10, backgroundColor: "#eee" }}
                >
                  <Text style={{ fontWeight: "800" }}>-</Text>
                </Pressable>

                <Text style={{ minWidth: 30, textAlign: "center", fontWeight: "700" }}>{n}</Text>

                <Pressable
                  onPress={() => setQty((p) => ({ ...p, [item.itemcd]: (p[item.itemcd] ?? 0) + 1 }))}
                  style={{ padding: 10, borderRadius: 10, backgroundColor: "#eee" }}
                >
                  <Text style={{ fontWeight: "800" }}>+</Text>
                </Pressable>
              </View>
            </View>
          );
        }}
      />

      <PrimaryButton
        title="Review Request"
        onPress={() => navigation.navigate("RequestReview", { picked })}
        disabled={picked.length === 0}
        backgroundColor={picked.length === 0 ? "#ddd" : "#111"}
        borderColor={picked.length === 0 ? "#ddd" : "#111"}
        textColor="#fff"
      />
    </View>
  );
}
