// src/components/modals/SelectionModal.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  FlatList,
  TextInput,
  Platform,
  StatusBar, 
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../../context/ThemeProvider';
import { hexToRGBA } from '../../utils/colors';
import { ModalShell } from "./ModalShell";
import { modalIcon, modalType } from "./modalTokens";

interface SelectionItem {
  label: string;
  value: string;
  subtitle?: string;
}

interface SelectionModalProps {
  visible: boolean;
  title: string;
  items: SelectionItem[];
  selectedValue?: string;
  onSelect: (value: SelectionItem) => void;
  onClose: () => void;
  searchable?: boolean;
  emptyMessage?: string;
}

export default function SelectionModal({
  visible,
  title,
  items,
  selectedValue,
  onSelect,
  onClose,
  searchable = false,
  emptyMessage = 'No items found',
}: SelectionModalProps) {
  const { theme } = useAppTheme();
  const c = theme.colors;
  const [search, setSearch] = useState('');

  const filteredItems = searchable
    ? items.filter(item =>
        item.label.toLowerCase().includes(search.toLowerCase()) ||
        item.subtitle?.toLowerCase().includes(search.toLowerCase())
      )
    : items;

  // Get solid background colors (not transparent)
  const modalBg = c.surface;
  const headerBg = c.surface2;
  const itemBg = c.surface2;
  const searchBg = c.surface2;
  const borderColor = c.border;

  const renderItem = ({ item }: { item: SelectionItem }) => (
    <Pressable
      onPress={() => {
        onSelect(item);
        onClose();
      }}
      style={({ pressed }) => ({
        paddingVertical: 16,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: borderColor,
        backgroundColor: selectedValue === item.value
          ? hexToRGBA(c.accent, 0.12)
          : pressed
          ? c.surface2
          : modalBg,
        flexDirection: 'row',
        alignItems: 'center',
      })}
    >
      <View style={{ flex: 1 }}>
        <Text
          style={{
            color: selectedValue === item.value ? c.accent : c.text,
            fontSize: modalType.body.fontSize,
            fontWeight: selectedValue === item.value ? '700' : '500',
          }}
        >
          {item.label}
        </Text>
        {item.subtitle && (
          <Text
            style={{
              color: selectedValue === item.value ? c.accent + 'AA' : c.muted,
              fontSize: modalType.caption.fontSize,
              marginTop: 2,
            }}
          >
            {item.subtitle}
          </Text>
        )}
      </View>
      {selectedValue === item.value && (
        <Feather name="check-circle" size={modalIcon.row} color={c.accent} />
      )}
    </Pressable>
  );
  // statusBarTranslucent set to false to not cover status bar
  return (
    <>
      <StatusBar
        backgroundColor={theme.mode === 'dark' ? 'rgba(0,0,0,0.7)' : 'rgba(0,0,0,0.5)'}
        barStyle={theme.mode === 'dark' ? 'light-content' : 'dark-content'}
      />

      <ModalShell
        visible={visible}
        onClose={onClose}
        title={title}
        animationType="slide"
        variant="sheet"
        maxHeight="85%"
        closeOnBackdrop={true}
        useSafeArea={true}
        keyboardAvoiding={true}
        backgroundColor={modalBg}
        borderColor={borderColor}
        headerBackgroundColor={headerBg}
        overlayColor={c.overlay}
        closeIconColor={c.text}
        bodyStyle={{ paddingHorizontal: 0, paddingVertical: 0 }}
        footer={
          !searchable ? (
            <Pressable
              onPress={onClose}
              style={{
                paddingVertical: 14,
                paddingHorizontal: 16,
                backgroundColor: itemBg,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: borderColor,
                alignItems: 'center',
              }}
            >
              <Text
                style={{
                  color: c.text,
                  fontWeight: modalType.button.fontWeight,
                  fontSize: modalType.button.fontSize,
                }}
              >
                Cancel
              </Text>
            </Pressable>
          ) : null
        }
      >
        {/* Search (if enabled) */}
        {searchable && (
          <View style={{ 
            paddingHorizontal: 16, 
            paddingVertical: 16,
            borderBottomWidth: 1,
            borderBottomColor: borderColor,
            backgroundColor: itemBg,
          }}>
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: searchBg,
              borderRadius: 12,
              paddingHorizontal: 16,
              borderWidth: 1,
              borderColor: borderColor,
            }}>
              <Feather name="search" size={modalIcon.medium} color={c.muted} />
              <TextInput
                placeholder="Search..."
                placeholderTextColor={c.muted}
                value={search}
                onChangeText={setSearch}
                style={{
                  flex: 1,
                  color: c.text,
                  paddingVertical: 12,
                  paddingHorizontal: 12,
                  fontSize: modalType.body.fontSize,
                }}
                autoFocus={true}
              />
              {search.length > 0 && (
                <Pressable onPress={() => setSearch('')} style={{ padding: 4 }}>
                  <Feather name="x-circle" size={modalIcon.medium} color={c.muted} />
                </Pressable>
              )}
            </View>
          </View>
        )}

        {/* List */}
        <FlatList
          data={filteredItems}
          keyExtractor={(item, index) => `${item.value}-${index}`}
          renderItem={renderItem}
          ListEmptyComponent={
            <View style={{ 
              padding: 40, 
              alignItems: 'center',
              backgroundColor: modalBg,
            }}>
              <Feather name="search" size={modalIcon.empty} color={c.muted} />
              <Text
                style={{
                  color: c.muted,
                  marginTop: 10,
                  fontSize: modalType.body.fontSize,
                }}
              >
                {emptyMessage}
              </Text>
            </View>
          }
          contentContainerStyle={{ paddingBottom: Platform.OS === 'ios' ? 32 : 16 }}
          showsVerticalScrollIndicator={false}
        />
      </ModalShell>
    </>
  );
}
