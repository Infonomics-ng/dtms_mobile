import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { hexToRGBA } from '../../../../utils/colors';
import ItemRow from './ItemRow';
import { typeScale } from "../../../../styles/typeScale";

interface ItemsTableProps {
  items: Array<{
    id: string;

    itemcd: string;
    name: string;
    price: number;
    qty: number;
    isSerialize: boolean;
    isAirtime: boolean;
    serials: string[];
    serialRange?: { start: string; end: string };
  }>;
  colors: any;
  showCurrencySymbol?: boolean;
}

const ItemsTable: React.FC<ItemsTableProps> = ({ items, colors: c, showCurrencySymbol = true }) => {
  return (
    <>
      <View style={[styles.tableHeader, { 
        backgroundColor: hexToRGBA('#000000', 0.03),
        borderTopColor: hexToRGBA('#000000', 0.1),
        borderBottomColor: hexToRGBA('#000000', 0.1)
      }]}>
        <View style={styles.itemColumn}>
          <Text style={[styles.tableHeaderText, { color: c.muted }]}>ITEM</Text>
        </View>
        <View style={styles.qtyColumn}>
          <Text style={[styles.tableHeaderText, { color: c.muted }]}>QTY</Text>
        </View>
        <View style={styles.priceColumn}>
          <Text style={[styles.tableHeaderText, { color: c.muted }]}>PRICE</Text>
        </View>
        <View style={styles.totalColumn}>
          <Text style={[styles.tableHeaderText, { color: c.muted }]}>TOTAL</Text>
        </View>
      </View>

      <View style={styles.itemsList}>
        {items.map((item, index) => (
          <ItemRow
            key={item.id}
            item={item}
            isLast={index === items.length - 1}
            colors={c}
            showCurrencySymbol={showCurrencySymbol}
          />
        ))}
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  tableHeader: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  tableHeaderText: {
    fontSize: typeScale.captionSm.fontSize,
    fontWeight: '900',
    textTransform: 'uppercase',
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
  itemsList: {
    paddingHorizontal: 16,
  },
});

export default ItemsTable;
