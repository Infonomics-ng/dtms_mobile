import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { typeScale } from "../../../../styles/typeScale";

const styles = StyleSheet.create({
  receiptFooter: {
    padding: 16,
    paddingTop: 0,
    alignItems: 'center',
  },
  footerNote: {
    fontSize: typeScale.caption.fontSize,
    textAlign: 'center',
    marginBottom: 4,
  },
  footerNoteSmall: {
    fontSize: typeScale.tiny.fontSize,
    textAlign: 'center',
  },
});

interface ReceiptFooterProps {
  colors: any;
}

const ReceiptFooter: React.FC<ReceiptFooterProps> = ({ colors }) => {
  return (
    <View style={styles.receiptFooter}>
      <Text style={[styles.footerNote, { color: colors.muted }]}>
        Thank you for your business!
      </Text>
      <Text style={[styles.footerNoteSmall, { color: colors.muted }]}>
        Generated on {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </Text>
    </View>
  );
};

export default ReceiptFooter;