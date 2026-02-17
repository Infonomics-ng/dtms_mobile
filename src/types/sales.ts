// src/types/sales.ts - UPDATED VERSION
export type CustomerType = "REGISTERED" | "COD";
 
export interface SalesHeader {
  customerType: CustomerType;
  customercd: string;
  customername: string;
  salesType: string; // Always "Normal Sale" for now
  salesDate: string; // ISO format YYYY-MM-DD
  deliveryDate: string; // Same as salesDate
  storecd: string;
  storeName: string;
  firsEnabled: boolean;
  
  // COD fields (only for COD)
  deliveryphone?: string;
  deliveryaddress?: string;
  deliverto?: string;
  email?: string;
}

export interface CartLine {
  id: string;
  itemcd: string;
  name: string;
  price: number;
  base_price?: number;
  base_price_incltax?: number;
  unit_discount?: number;
  qty: number;
  isSerialize: boolean; // Changed from optional to required
  serials: string[]; // Always an array, even for single serials
  isAirtime?: boolean; // NEW: Distinguish between serialized stock and airtime
  serialRange?: { // NEW: For range-based serials
    start: string;
    end: string;
  };
}

export interface Totals {
  subtotal: number;
  discount: number;
  tax: number;
  taxRate?: number;
  total: number;
}

export interface PaymentInfo {
  payMode: string;
  amountPaid: number;
  reference?: string;
}

export interface SalesPayload {
  header: SalesHeader;
  lines: CartLine[];
  totals: Totals;
  payment: PaymentInfo;
}
