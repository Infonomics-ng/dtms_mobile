import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { hexToRGBA } from '../../../../utils/colors';
import { typeScale } from "../../../../styles/typeScale";

interface ReceiptHeaderProps {
  companyName: string;
  storeName: string;
  storeCode: string;
  salesDate: string;
  transno?: string;
  colors: any;
}

export const ReceiptHeader: React.FC<ReceiptHeaderProps> = ({
  companyName,
  storeName,
  storeCode,
  salesDate,
  transno,
  colors: c,
}) => {
  const normalize = (v: string) => String(v || "").trim().toLowerCase();
  const showStoreName = normalize(companyName) !== normalize(storeName);
  return (
    <View style={styles.receiptHeader}>
      <View style={styles.companyInfo}>
        <Text style={[styles.companyName, { color: c.text }]}>{companyName}</Text>
        {showStoreName ? (
          <Text style={[styles.storeName, { color: c.accentTextStrong }]}>{storeName}</Text>
        ) : null}
        <Text style={[styles.storeCode, { color: c.muted }]}>Store Code: {storeCode}</Text>
        {transno ? (
          <Text style={[styles.storeCode, { color: c.muted }]}>Trans No: {transno}</Text>
        ) : null}
      </View>
      
      <View style={styles.receiptMeta}>
        <View style={[styles.statusBadge, { backgroundColor: hexToRGBA(c.success, 0.1) }]}>
          <Text style={[styles.statusText, { color: c.success }]}>SALE</Text>
        </View>
        <Text style={[styles.dateText, { color: c.muted }]}>{salesDate}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  receiptHeader: {
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  companyInfo: {
    flex: 1,
  },
  companyName: {
    fontSize: typeScale.titleSm.fontSize,
    fontWeight: "900",
    marginBottom: 4,
  },
  storeName: {
    fontSize: typeScale.body.fontSize,
    fontWeight: "700",
    marginBottom: 2,
  },
  storeCode: {
    fontSize: typeScale.caption.fontSize,
  },
  receiptMeta: {
    alignItems: "flex-end",
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginBottom: 8,
  },
  statusText: {
    fontSize: typeScale.captionSm.fontSize,
    fontWeight: "900",
  },
  dateText: {
    fontSize: typeScale.caption.fontSize,
  },
});
