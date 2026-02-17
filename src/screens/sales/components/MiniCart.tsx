import React from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { CartLine } from '../../../types/sales';
import { hexToRGBA } from '../../../utils/colors';
import { formatCurrency, calculateCartItemTotal } from '../utils';
import { typeScale } from "../../../styles/typeScale";

interface MiniCartProps {
  cart: CartLine[];

  isVisible: boolean;
  onClose: () => void;
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveFromCart: (id: string) => void;
  onEditSerials?: (item: CartLine) => void; // Make it optional
  colors: any;
}

export const MiniCart: React.FC<MiniCartProps> = ({
  cart,
  isVisible,
  onClose,
  onUpdateQuantity,
  onRemoveFromCart,
  onEditSerials, // Now optional
  colors: c,
}) => {
  if (!isVisible || cart.length === 0) return null;

  const subtotal = cart.reduce((sum, item) => sum + calculateCartItemTotal(item), 0);
  const total = subtotal;

  return (
    <View style={styles.container}>
      <View style={[styles.miniCart, { 
        backgroundColor: c.surface3, 
        borderColor: c.border 
      }]}>
        {/* Mini Cart Header */}
        <View style={[styles.header, { 
          borderBottomColor: c.border,
          backgroundColor: c.surface3,
        }]}>
          <Text style={[styles.title, { color: c.text }]}>
            Cart ({cart.length})
          </Text>
          <Pressable onPress={onClose}>
            <Feather name="x" size={20} color={c.text} />
          </Pressable>
        </View>
        
        {/* Cart Items Scrollable List */}
        <ScrollView style={styles.scrollView}>
          {cart.map(item => (
            <View 
              key={item.id}
              style={[
                styles.itemRow,
                { borderBottomColor: hexToRGBA(c.border, 0.5) }
              ]}
            >
              <View style={styles.itemInfo}>
                <Text style={[styles.itemName, { color: c.text }]} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={[styles.itemDetails, { color: c.muted }]}>
                  {formatCurrency(item.price)} × {item.qty}
                </Text>
                
                {/* Show serial info for serialized items */}
                {item.isSerialize && (
                  <View style={styles.serialInfo}>
                    {item.serialRange ? (
                      <Text style={[styles.serialText, { color: c.info }]}>
                        Range: {item.serialRange.start} - {item.serialRange.end}
                      </Text>
                    ) : item.serials && item.serials.length > 0 ? (
                      <Text style={[styles.serialText, { color: c.info }]}>
                        {item.serials.length} serial(s)
                      </Text>
                    ) : (
                      <Text style={[styles.serialText, { color: c.warning }]}>
                        No serials captured
                      </Text>
                    )}
                  </View>
                )}
              </View>
              
              {/* Quantity Controls */}
              <View style={styles.controls}>
                {item.isSerialize && !item.serialRange  && onEditSerials ? (
                  <Pressable onPress={() => onEditSerials(item)}>
                    <Feather name="edit" size={16} color={c.info} />
                  </Pressable>
                ) : (
                  <>
                    <Pressable onPress={() => onUpdateQuantity(item.id, -1)}>
                      <Feather name="minus-circle" size={18} color={c.text} />
                    </Pressable>
                    <Text style={[styles.quantity, { color: c.text }]}>
                      {item.qty}
                    </Text>
                    <Pressable onPress={() => onUpdateQuantity(item.id, 1)}>
                      <Feather name="plus-circle" size={18} color={c.text} />
                    </Pressable>
                  </>
                )}
                
                {/* For serialized items with range, show edit button */}
                {item.isSerialize && item.serialRange  && onEditSerials && (
                  <Pressable 
                    onPress={() => onEditSerials(item)} 
                    style={styles.editButton}
                  >
                    <Feather name="edit" size={16} color={c.info} />
                  </Pressable>
                )}
                
                <Pressable 
                  onPress={() => onRemoveFromCart(item.id)} 
                  style={styles.removeButton}
                >
                  <Feather name="trash-2" size={16} color={c.danger} />
                </Pressable>
              </View>
            </View>
          ))}
        </ScrollView>
        
        {/* Cart Total Section */}
        <View style={[styles.footer, { 
          borderTopColor: c.border,
          backgroundColor: c.surface3,
        }]}>
          <View style={styles.totalRow}>
            <Text style={[styles.totalLabel, { color: c.text }]}>Subtotal</Text>
            <Text style={[styles.totalValue, { color: c.text }]}>
              {formatCurrency(subtotal)}
            </Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={[styles.grandTotalLabel, { color: c.text }]}>Total</Text>
            <Text style={[styles.grandTotalValue, { color: c.accentTextStrong }]}>
              {formatCurrency(total)}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 60,
    right: 16,
    width: 300,
    maxHeight: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
  },
  miniCart: {
    borderRadius: 12,
    borderWidth: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontWeight: '900',
    fontSize: typeScale.bodyLg.fontSize,
  },
  scrollView: {
    maxHeight: 300,
  },
  itemRow: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontWeight: '600',
    fontSize: typeScale.bodySm.fontSize,
  },
  itemDetails: {
    fontSize: typeScale.captionSm.fontSize,
    marginTop: 2,
  },
  serialInfo: {
    marginTop: 4,
  },
  serialText: {
    fontSize: typeScale.tiny.fontSize,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quantity: {
    fontWeight: '700',
    fontSize: typeScale.body.fontSize,
    minWidth: 30,
    textAlign: 'center',
  },
  editButton: {
    marginLeft: 8,
  },
  removeButton: {
    marginLeft: 8,
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  totalLabel: {
    fontSize: typeScale.bodySm.fontSize,
  },
  totalValue: {
    fontWeight: '700',
    fontSize: typeScale.body.fontSize,
  },
  grandTotalLabel: {
    fontWeight: '900',
    fontSize: typeScale.titleSm.fontSize,
  },
  grandTotalValue: {
    fontWeight: '900',
    fontSize: typeScale.title.fontSize,
  },
});
