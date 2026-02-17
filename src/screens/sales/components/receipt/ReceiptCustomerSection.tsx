import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { hexToRGBA } from '../../../../utils/colors';
import { getCustomerTypeLabel } from '../../utils';
import { typeScale } from "../../../../styles/typeScale";

interface ReceiptCustomerSectionProps {
  customerType: string;

  customerCode: string;
  customerName: string;
  deliveryphone?: string;
  deliveryaddress?: string;
  email?: string;
  colors: any;
}

export const ReceiptCustomerSection: React.FC<ReceiptCustomerSectionProps> = ({
  customerType,
  customerCode,
  customerName,
  deliveryphone,
  deliveryaddress,
  email,
  colors: c,
}) => {
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: c.text }]}>Customer Details</Text>
      <View style={styles.customerGrid}>
        <View style={styles.customerInfo}>
          <Text style={[styles.infoLabel, { color: c.muted }]}>Customer</Text>
          <Text style={[styles.infoValue, { color: c.text }]}>{customerName}</Text>
        </View>
        <View style={styles.customerInfo}>
          <Text style={[styles.infoLabel, { color: c.muted }]}>Type</Text>
          <Text style={[styles.infoValue, { color: c.text }]}>{getCustomerTypeLabel(customerType)}</Text>
        </View>
        <View style={styles.customerInfo}>
          <Text style={[styles.infoLabel, { color: c.muted }]}>ID</Text>
          <Text style={[styles.infoValue, { color: c.text }]}>{customerCode}</Text>
        </View>
      </View>
      
      {/* COD Details if applicable */}
      {customerType === "COD" && (
        <View style={[styles.codDetails, { backgroundColor: hexToRGBA(c.border, 0.1) }]}>
          <View style={styles.codRow}>
            <Text style={[styles.codLabel, { color: c.muted }]}>Delivery Phone:</Text>
            <Text style={[styles.codValue, { color: c.text }]}>{deliveryphone}</Text>
          </View>
          <View style={styles.codRow}>
            <Text style={[styles.codLabel, { color: c.muted }]}>Address:</Text>
            <Text style={[styles.codValue, { color: c.text }]}>{deliveryaddress}</Text>
          </View>
          {email && (
            <View style={styles.codRow}>
              <Text style={[styles.codLabel, { color: c.muted }]}>Email:</Text>
              <Text style={[styles.codValue, { color: c.text }]}>{email}</Text>
            </View>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: typeScale.body.fontSize,
    fontWeight: "900",
    marginBottom: 12,
  },
  customerGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 12,
  },
  customerInfo: {
    width: "50%",
    marginBottom: 8,
  },
  infoLabel: {
    fontSize: typeScale.captionSm.fontSize,
    fontWeight: "600",
    marginBottom: 2,
  },
  infoValue: {
    fontSize: typeScale.bodySm.fontSize,
    fontWeight: "700",
  },
  codDetails: {
    marginTop: 8,
    padding: 12,
    borderRadius: 8,
  },
  codRow: {
    flexDirection: "row",
    marginBottom: 4,
  },
  codLabel: {
    fontSize: typeScale.captionSm.fontSize,
    fontWeight: "600",
    width: 100,
  },
  codValue: {
    fontSize: typeScale.captionSm.fontSize,
    fontWeight: "600",
    flex: 1,
  },
});