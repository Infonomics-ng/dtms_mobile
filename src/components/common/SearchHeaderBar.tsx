import React from "react";
import { View, Text, Pressable, TextInput, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { typeScale } from "../../styles/typeScale";

type Props = {
  title: string;
  searchValue: string;
  isSearchActive: boolean;
  onSearchActiveChange: (next: boolean) => void;
  onSearchChange: (value: string) => void;
  activeFilterCount?: number;
  onFilterPress: () => void;
  colors: any;
};

export default function SearchHeaderBar({
  title,
  searchValue,
  isSearchActive,
  onSearchActiveChange,
  onSearchChange,
  activeFilterCount = 0,
  onFilterPress,
  colors: c,
}: Props) {
  return (
    <View
      style={{
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: c.border,
        backgroundColor: c.surface,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      {isSearchActive ? (
        <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Pressable onPress={() => onSearchActiveChange(false)}>
            <Feather name="chevron-left" size={20} color={c.muted} />
          </Pressable>
          <TextInput
            value={searchValue}
            onChangeText={onSearchChange}
            placeholder="Search..."
            placeholderTextColor={c.muted}
            autoFocus
            style={{
              flex: 1,
              color: c.text,
              fontSize: typeScale.body.fontSize,
              paddingVertical: 6,
            }}
          />
          {searchValue ? (
            <Pressable onPress={() => onSearchChange("")}>
              <Feather name="x" size={18} color={c.muted} />
            </Pressable>
          ) : null}
        </View>
      ) : (
        <>
          <Text style={{ color: c.text, fontWeight: "900", fontSize: typeScale.titleSm.fontSize }}>
            {title}
          </Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <Pressable
              onPress={() => onSearchActiveChange(true)}
              style={{ padding: 4, position: "relative" }}
            >
              <Feather name="search" size={18} color={c.muted} />
              {searchValue ? (
                <View style={[styles.dot, { backgroundColor: c.success }]} />
              ) : null}
            </Pressable>
            <Pressable onPress={onFilterPress} style={{ padding: 4, position: "relative" }}>
              <Feather name="filter" size={18} color={activeFilterCount > 0 ? c.accent : c.muted} />
              {activeFilterCount > 0 ? (
                <View style={[styles.badge, { backgroundColor: c.accent }]}>
                  <Text style={[styles.badgeText, { color: c.accentText }]}>
                    {activeFilterCount}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  dot: {
    position: "absolute",
    top: 2,
    right: 2,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  badge: {
    position: "absolute",
    top: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    justifyContent: "center",
    alignItems: "center",
  },
  badgeText: {
    fontSize: typeScale.nano.fontSize,
    fontWeight: "900",
  },
});
