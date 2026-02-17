import React from "react";
import { View, Text, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";

type StoreInfoCardProps = {
  colors: any;
  styles: any;
  store: any;
  onChangeStore: () => void;
};

const StoreInfoCard: React.FC<StoreInfoCardProps> = ({
  colors: c,
  styles,
  store,
  onChangeStore,
}) => {
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: c.text }]}>Current Store</Text>
      <View style={[styles.storeCard, { backgroundColor: c.surface, borderColor: c.border }]}>
        <View style={styles.storeHeader}>
          <Feather name="shopping-bag" size={20} color={c.accent} />
          <Text style={[styles.storeName, { color: c.text }]}>
            {store?.storeName ?? "No store selected"}
          </Text>
        </View>
        <Text style={[styles.storeCode, { color: c.muted }]}>
          Store Code: {store?.storecd ?? "-"}
        </Text>
        <Text style={[styles.storeAddress, { color: c.muted }]}>
          {store?.locationName
            ? `${store.locationName}${store.locationcd ? ` (${store.locationcd})` : ""}`
            : "-"}
        </Text>
        <Pressable
          style={[styles.changeStoreButton, { borderColor: c.border }]}
          onPress={onChangeStore}
        >
          <Text style={[styles.changeStoreText, { color: c.accentTextStrong }]}>Change Store</Text>
        </Pressable>
      </View>
    </View>
  );
};

export default StoreInfoCard;
