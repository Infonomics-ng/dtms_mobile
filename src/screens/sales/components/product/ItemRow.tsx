import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { hexToRGBA } from '../../../../utils/colors';
import { formatCurrency, formatCurrencyNoSymbol } from '../../utils';
import { typeScale } from "../../../../styles/typeScale";

interface ItemRowProps {
  item: {
    id: string;

    itemcd: string;
    name: string;
    price: number;
    qty: number;
    isSerialize: boolean;
    isAirtime: boolean;
    serials: string[];
    serialRange?: { start: string; end: string };
  };
  isLast: boolean;
  colors: any;
  showCurrencySymbol?: boolean;
}

const ItemRow: React.FC<ItemRowProps> = ({ item, isLast, colors: c, showCurrencySymbol = true }) => {
  const itemTotal = item.price * item.qty;
  const formatAmount = showCurrencySymbol ? formatCurrency : formatCurrencyNoSymbol;

  return (
    <View style={[
      styles.itemRow, 
      !isLast && { 
        borderBottomWidth: 1, 
        borderBottomColor: hexToRGBA(c.border, 0.3) 
      }
    ]}>
      <View style={styles.itemColumn}>
        <Text style={[styles.itemName, { color: c.text }]} numberOfLines={2}>
          {item.name}
        </Text>
        <Text style={[styles.itemCode, { color: c.muted }]}>{item.itemcd}</Text>
        
        {/* Serial info */}
        {item.isSerialize && (
          <View style={styles.serialInfo}>
            {item.serialRange ? (
              <Text style={[styles.serialText, { color: c.info }]}>
                Range: {item.serialRange.start} - {item.serialRange.end}
              </Text>
            ) : item.serials.length > 0 ? (
              <Text style={[styles.serialText, { color: c.info }]}>
                {item.serials.length} serial(s)
              </Text>
            ) : (
              <Text style={[styles.serialText, { color: c.warning }]}>
                No serials
              </Text>
            )}
          </View>
        )}
      </View>
      
      <View style={styles.qtyColumn}>
        <Text style={[styles.itemQty, { color: c.text }]}>{item.qty}</Text>
      </View>
      
      <View style={styles.priceColumn}>
        <Text style={[styles.itemPrice, { color: c.text }]}>
          {formatAmount(item.price)}
        </Text>
      </View>
      
      <View style={styles.totalColumn}>
        <Text style={[styles.itemTotal, { color: c.accentTextStrong }]}>
          {formatAmount(itemTotal)}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  itemRow: {
    flexDirection: 'row',
    paddingVertical: 12,
    alignItems: 'flex-start',
  },
  itemColumn: {
    flex: 3,
  },
  qtyColumn: {
    flex: 1,
    alignItems: 'center',
  },
  priceColumn: {
    flex: 1.5,
    alignItems: 'flex-end',
  },
  totalColumn: {
    flex: 1.5,
    alignItems: 'flex-end',
  },
  itemName: {
    fontSize: typeScale.bodySm.fontSize,
    fontWeight: '700',
    marginBottom: 4,
  },
  itemCode: {
    fontSize: typeScale.captionSm.fontSize,
    fontWeight: '600',
    marginBottom: 4,
  },
  serialInfo: {
    marginTop: 2,
  },
  serialText: {
    fontSize: typeScale.tiny.fontSize,
    fontWeight: '600',
  },
  itemQty: {
    fontSize: typeScale.bodySm.fontSize,
    fontWeight: '700',
  },
  itemPrice: {
    fontSize: typeScale.bodySm.fontSize,
    fontWeight: '700',
  },
  itemTotal: {
    fontSize: typeScale.body.fontSize,
    fontWeight: '900',
  },
});

export default ItemRow;
