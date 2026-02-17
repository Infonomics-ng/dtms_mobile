import * as Print from 'expo-print'; // Changed import
import * as Sharing from 'expo-sharing';
import { formatDate, formatCurrency, getCustomerTypeLabel } from './salesFormatters';

interface ReceiptData {
  header: {
    companyName?: string;
    storeName: string;
    storeCode: string;
    customerName: string;
    customerCode: string;
    customerType: string;
    salesDate: string;
    deliveryphone?: string;
    deliveryaddress?: string;
    email?: string;
  };
  items: Array<{
    name: string;
    code: string;
    price: number;
    qty: number;
    serials?: string[];
    serialRange?: { start: string; end: string };
  }>;
  totals: {
    subtotal: number;
    discount?: number;
    tax?: number;
    taxRate?: number;
    total: number;
  };
}

export const generateReceiptHTML = (data: ReceiptData): string => {
  // Your HTML generation logic remains the same...
  const companyName = data.header.companyName || "Your Company Name";
  // ... (rest of your existing generateReceiptHTML function)
  return `<!DOCTYPE html>...`;
};

export const printReceipt = async (data: ReceiptData): Promise<boolean> => {
  try {
    const html = generateReceiptHTML(data);
    
    // ✅ Correct method call from 'expo-print'
    await Print.printAsync({
      html,
      orientation: Print.Orientation.portrait,
      margins: {
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
      },
    });
    
    return true;
  } catch (error) {
    console.error('Print error:', error);
    return false;
  }
};

export const shareReceiptAsPDF = async (data: ReceiptData): Promise<string | null> => {
  try {
    const html = generateReceiptHTML(data);
    
    // ✅ Correct method call from 'expo-print'
    const { uri } = await Print.printToFileAsync({
      html,
      // orientation: Print.Orientation.portrait,
    });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri);
    } else {
      console.warn("Sharing is not available on this device.");
    }
    
    return uri;
  } catch (error) {
    console.error('PDF generation error:', error);
    return null;
  }
};
