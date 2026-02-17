import React from 'react';
import { View, Text, Modal, Pressable, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { hexToRGBA } from '../../../utils/colors';
import { formatCurrency, calculateSubtotal } from '../utils';
import { typeScale } from "../../../styles/typeScale";

interface ExitConfirmationModalProps {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  cart: Array<{ price: number; qty: number; name: string }>;
  colors: any;
}

const ExitConfirmationModal: React.FC<ExitConfirmationModalProps> = ({
  visible,
  onCancel,
  onConfirm,
  cart,
  colors: c,
}) => {
  const itemCount = cart.length;
  const total = calculateSubtotal(cart);

  return (
    <Modal
      transparent={true}
      visible={visible}
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: c.surface }]}>
          <View style={[styles.modalHeader, { borderBottomColor: c.border }]}>
            <Feather name="alert-triangle" size={24} color={c.warning} />
            <Text style={[styles.modalTitle, { color: c.text }]}>
              Exit Sales Flow?
            </Text>
          </View>

          <View style={styles.modalBody}>
            <Text style={[styles.modalText, { color: c.muted }]}>
              {itemCount > 0 
                ? `You have ${itemCount} item${itemCount > 1 ? 's' : ''} in your cart.`
                : 'You are about to exit the sales flow.'
              }
            </Text>
            
            {itemCount > 0 && (
              <View style={[styles.cartSummary, { backgroundColor: hexToRGBA(c.border, 0.1) }]}>
                <View style={styles.cartSummaryRow}>
                  <Text style={[styles.cartLabel, { color: c.text }]}>Items in cart:</Text>
                  <Text style={[styles.cartValue, { color: c.text }]}>{itemCount}</Text>
                </View>
                <View style={styles.cartSummaryRow}>
                  <Text style={[styles.cartLabel, { color: c.text }]}>Total amount:</Text>
                  <Text style={[styles.cartValue, { color: c.accentTextStrong }]}>
                    {formatCurrency(total)}
                  </Text>
                </View>
                
                <View style={[styles.warningBox, { backgroundColor: hexToRGBA(c.warning, 0.1) }]}>
                  <Feather name="info" size={14} color={c.warning} />
                  <Text style={[styles.warningText, { color: c.warning }]}>
                    All unsaved items will be lost.
                  </Text>
                </View>
              </View>
            )}
            
            <Text style={[styles.confirmText, { color: c.text }]}>
              Are you sure you want to exit?
            </Text>
          </View>

          <View style={[styles.modalFooter, { borderTopColor: c.border }]}>
            <Pressable
              onPress={onCancel}
              style={[styles.modalButton, styles.cancelButton, { borderColor: c.border }]}
            >
              <Text style={[styles.buttonText, { color: c.text }]}>
                Continue Sale
              </Text>
            </Pressable>
            <Pressable
              onPress={onConfirm}
              style={[styles.modalButton, styles.confirmButton, { 
                backgroundColor: itemCount > 0 ? c.danger : c.muted 
              }]}
            >
              <Text style={[styles.buttonText, { color: '#fff' }]}>
                {itemCount > 0 ? 'Discard & Exit' : 'Exit'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 16,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 20,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: typeScale.title.fontSize,
    fontWeight: '900',
    flex: 1,
  },
  modalBody: {
    padding: 20,
  },
  modalText: {
    fontSize: typeScale.body.fontSize,
    marginBottom: 16,
  },
  cartSummary: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  cartSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cartLabel: {
    fontSize: typeScale.bodySm.fontSize,
    fontWeight: '600',
  },
  cartValue: {
    fontSize: typeScale.body.fontSize,
    fontWeight: '700',
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 6,
    marginTop: 12,
  },
  warningText: {
    fontSize: typeScale.caption.fontSize,
    fontWeight: '600',
    flex: 1,
  },
  confirmText: {
    fontSize: typeScale.body.fontSize,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 8,
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 16,
    borderTopWidth: 1,
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelButton: {
    borderWidth: 1,
    backgroundColor: 'transparent',
  },
  confirmButton: {
    // backgroundColor set via style prop
  },
  buttonText: {
    fontSize: typeScale.body.fontSize,
    fontWeight: '700',
  },
});

export default ExitConfirmationModal;
