// src/components/sales/CustomerSelector.tsx
import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../../context/ThemeProvider';
import { typeScale } from "../../styles/typeScale";

interface CustomerSelectorProps {
  label: string;

  value: string;
  subtitle?: string;
  onPress: () => void;
  error?: boolean;
}

export default function CustomerSelector({
  label,
  value,
  subtitle,
  onPress,
  error = false,
}: CustomerSelectorProps) {
  const { theme } = useAppTheme();
  const c = theme.colors;

  return (
    <Pressable
      onPress={onPress}
      style={{
        backgroundColor: c.surface,
        borderWidth: 2,
        borderColor: error ? c.danger : c.border,
        borderRadius: 12,
        padding: 16,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Text style={{
            color: c.muted,
            fontSize: typeScale.caption.fontSize,
            fontWeight: '600',
            marginBottom: 4,
          }}>
            {label}
          </Text>
          <Text style={{
            color: value ? c.text : c.muted,
            fontSize: typeScale.titleSm.fontSize,
            fontWeight: '800',
          }}>
            {value || 'Select customer'}
          </Text>
          {subtitle && (
            <Text style={{
              color: c.muted,
              fontSize: typeScale.captionSm.fontSize,
              marginTop: 2,
            }}>
              {subtitle}
            </Text>
          )}
        </View>
        <Feather name="chevron-right" size={20} color={c.muted} />
      </View>
    </Pressable>
  );
}