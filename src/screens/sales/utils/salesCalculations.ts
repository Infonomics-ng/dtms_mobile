export const calculateSubtotal = (cart: Array<{ price: number; base_price?: number; qty: number }>): number => {
  return cart.reduce((sum, item) => {
    const base = typeof item.base_price === "number" ? item.base_price : item.price;
    return sum + (base * item.qty);
  }, 0);
};

export const calculateDiscountTotal = (cart: Array<{ unit_discount?: number; qty: number }>): number => {
  return cart.reduce((sum, item) => {
    const unitDiscount = typeof item.unit_discount === "number" ? item.unit_discount : 0;
    return sum + (unitDiscount * item.qty);
  }, 0);
};

export const calculateTaxTotal = (cart: Array<{ base_price?: number; base_price_incltax?: number; qty: number }>): number => {
  return cart.reduce((sum, item) => {
    if (typeof item.base_price_incltax !== "number" || typeof item.base_price !== "number") {
      return sum;
    }
    const vat = Math.max(0, item.base_price_incltax - item.base_price);
    return sum + (vat * item.qty);
  }, 0);
};

export const calculateTotal = (cart: Array<{ price: number; base_price?: number; base_price_incltax?: number; unit_discount?: number; qty: number }>): number => {
  const subtotal = calculateSubtotal(cart);
  const discount = calculateDiscountTotal(cart);
  const tax = calculateTaxTotal(cart);
  return subtotal - discount + tax;
};

export const calculateCartItemTotal = (item: { price: number; qty: number }): number => {
  return item.price * item.qty;
};

export const calculateRemainingSerials = (maxQuantity: number, currentCount: number): number => {
  return Math.max(0, maxQuantity - currentCount);
};
