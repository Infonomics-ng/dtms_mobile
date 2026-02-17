import { useState, useCallback } from 'react';
import { showMessage } from '../../../services/messageService';
import { CartLine } from '../../../types/sales';

export const useCart = () => {
  const [cart, setCart] = useState<CartLine[]>([]);

  const [showMiniCart, setShowMiniCart] = useState(false);

  const getRangeQuantity = (range: { start: string; end: string } | null): number => {
    if (!range) return 1;
    const getLastNumber = (value: string) => {
      const match = String(value ?? "").match(/(\d+)(?!.*\d)/);
      return match ? parseInt(match[1], 10) : Number.NaN;
    };
    const startNum = getLastNumber(range.start);
    const endNum = getLastNumber(range.end);
    if (Number.isNaN(startNum) || Number.isNaN(endNum)) return 1;
    if (endNum < startNum) return 1;
    return Math.max(1, endNum - startNum + 1);
  };

  const addToCart = useCallback((product: any, serials: string[] = [], range: { start: string; end: string } | null = null) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.itemcd === product.sku);
      const rangeQty = product.isSerialize && range ? getRangeQuantity(range) : null;
      
      if (existing) {
        // Update existing item
        return prev.map((item) =>
          item.itemcd === product.sku 
            ? { 
                ...item, 
                qty: product.isSerialize
                  ? (range ? rangeQty || 1 : Math.max(serials.length, 1))
                  : item.qty + 1,
                serials: product.isSerialize ? serials : item.serials,
                serialRange: range || undefined
              } 
            : item
        );
      }
      
      // Add new item
      const newItem: CartLine = {
        id: `${product.sku}-${Date.now()}`,
        itemcd: product.sku,
        name: product.name,
        price: product.price,
        base_price: product.base_price,
        base_price_incltax: product.base_price_incltax,
        unit_discount: product.unit_discount,
        qty: product.isSerialize
          ? (range ? rangeQty || 1 : Math.max(serials.length, 1))
          : 1,
        isSerialize: product.isSerialize || false,
        isAirtime: product.isAirtime || false,
        serials: product.isSerialize ? serials : [],
        serialRange: range || undefined
      };
      
      return [...prev, newItem];
    });
  }, []);

  const updateQuantity = useCallback((id: string, delta: number, onEditSerials?: (item: CartLine) => void) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            // For serialized items, validate serials match quantity
            if (item.isSerialize) {
              if (item.serialRange) {
                const rangeQty = getRangeQuantity(item.serialRange);
                return { ...item, qty: rangeQty };
              }
              const newQty = Math.max(1, item.qty + delta);
              
              // For items with individual serials, check if we have enough
              if (!item.serialRange && item.serials.length > 0 && item.serials.length !== newQty) {
                showMessage({
                  title: 'Serial Mismatch',
                  message: `For serialized items, quantity must match serial count. You have ${item.serials.length} serial(s).`,
                  buttons: [{ text: 'Edit Serials', onPress: () => onEditSerials?.(item) }],
                });
                return item;
              }
              
              return { ...item, qty: newQty };
            }
            
            // For non-serialized items, just update quantity
            return { ...item, qty: Math.max(1, item.qty + delta) };
          }
          return item;
        })
        .filter((item) => item.qty > 0)
    );
  }, []);

  const removeFromCart = useCallback((id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toggleMiniCart = useCallback(() => {
    setShowMiniCart(prev => !prev);
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setShowMiniCart(false);
  }, []);

  return {
    cart,
    showMiniCart,
    addToCart,
    updateQuantity,
    removeFromCart,
    toggleMiniCart,
    clearCart,
    setShowMiniCart,
    setCart,
  };
};
