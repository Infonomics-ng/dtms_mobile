import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { hexToRGBA } from '../../../utils/colors';
import { formatCurrency, formatCurrencyNoSymbol } from '../utils';
import { typeScale } from "../../../styles/typeScale";

interface TotalsSectionProps {
  subtotal: number;
  discount: number;
  tax: number;
  taxRate?: number;
  total: number;
  colors: any;
  showCurrencySymbol?: boolean;
}

const TotalsSection: React.FC<TotalsSectionProps> = ({
  subtotal,
  discount,
  tax,
  taxRate,
  total,
  colors: c,
  showCurrencySymbol = true,
}) => {
  const formatAmount = showCurrencySymbol ? formatCurrency : formatCurrencyNoSymbol;
  return (
    <View style={styles.totalsSection}>
      <View style={styles.totalsRow}>
        <Text style={[styles.totalLabel, { color: c.muted }]}>Subtotal</Text>
        <Text style={[styles.totalValue, { color: c.text }]}>
          {formatAmount(subtotal)}
        </Text>
      </View>
      
      <View style={styles.totalsRow}>
        <Text style={[styles.totalLabel, { color: c.muted }]}>Discount</Text>
        <Text style={[styles.totalValue, { color: c.text }]}>
          {formatAmount(discount)}
        </Text>
      </View>
      
      <View style={styles.totalsRow}>
        <Text style={[styles.totalLabel, { color: c.muted }]}>
          {taxRate !== undefined ? `Tax (${taxRate.toFixed(2)}%)` : "Tax"}
        </Text>
        <Text style={[styles.totalValue, { color: c.text }]}>
          {formatAmount(tax)}
        </Text>
      </View>
      
      {/* Grand Total */}
      <View style={[styles.totalsRow, styles.grandTotalRow, { 
        borderTopColor: hexToRGBA(c.border, 0.5) 
      }]}>
        <Text style={[styles.grandTotalLabel, { color: c.text }]}>
          TOTAL
        </Text>
        <Text style={[styles.grandTotalValue, { color: c.accentTextStrong }]}>
          {formatAmount(total)}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  totalsSection: {
    padding: 16,
  },
  totalsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  totalLabel: {
    fontSize: typeScale.body.fontSize,
    fontWeight: '600',
  },
  totalValue: {
    fontSize: typeScale.body.fontSize,
    fontWeight: '700',
  },
  grandTotalRow: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
  },
  grandTotalLabel: {
    fontSize: typeScale.titleSm.fontSize,
    fontWeight: '900',
  },
  grandTotalValue: {
    fontSize: typeScale.title.fontSize,
    fontWeight: '900',
  },
});

export default TotalsSection;
