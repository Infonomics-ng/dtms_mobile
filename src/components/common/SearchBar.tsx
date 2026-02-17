import React from "react";
import { View, Text, Pressable, TextInput, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { typeScale } from "../../styles/typeScale";

type SearchBarProps = {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  onSearchPress: () => void;
  searching?: boolean;
  actionLabel?: string;
  loadingLabel?: string;
  metaText?: string;
  showAction?: boolean;
  colors: any;
};

export default function SearchBar({
  value,
  onChangeText,
  placeholder,
  onSearchPress,
  searching = false,
  actionLabel = "Search Server",
  loadingLabel = "Searching...",
  metaText,
  showAction = true,
  colors: c,
}: SearchBarProps) {
  return (
    <View style={[styles.searchBox, { borderColor: c.border, backgroundColor: c.surface }]}>
      <Feather name="search" size={16} color={c.muted} />
      <TextInput
        placeholder={placeholder}
        placeholderTextColor={c.muted}
        value={value}
        onChangeText={onChangeText}
        style={[styles.searchInput, { color: c.text }]}
      />
      {showAction && actionLabel ? (
        <Pressable onPress={onSearchPress} style={styles.searchBtn} disabled={searching}>
          <Text style={{ color: c.accentTextStrong, fontWeight: "800", fontSize: typeScale.captionSm.fontSize }}>
            {searching ? loadingLabel : actionLabel}
          </Text>
        </Pressable>
      ) : null}
      {metaText ? (
        <Text style={{ color: c.muted, fontSize: typeScale.captionSm.fontSize }}>{metaText}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  searchBox: {
    margin: 16,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: typeScale.body.fontSize,
  },
  searchBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
});
