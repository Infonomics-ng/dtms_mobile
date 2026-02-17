import { CartLine } from "../../../types/sales";

export const validateCart = (cart: CartLine[]): string[] => {
  const errors: string[] = [];
  
  if (cart.length === 0) {
    errors.push("Add at least one item");
  }
  
  // Check serialized items have correct number of serials
  cart
    .filter(item => item.isSerialize && !item.serialRange)
    .forEach(item => {
      if (item.serials.length !== item.qty) {
        errors.push(`"${item.name}" has ${item.serials.length} serial(s) but quantity is ${item.qty}`);
      }
    });
  
  return errors;
};

export const validateCODDetails = (
  deliveryPhone: string, 
  deliveryAddress: string, 
  firsEnabled: boolean,
  email?: string
): Record<string, string> => {
  const errors: Record<string, string> = {};

  if (!deliveryPhone.trim()) {
    errors.deliveryPhone = "Delivery phone is required";
  } else if (deliveryPhone.replace(/\D/g, "").length < 8) {
    errors.deliveryPhone = "Enter a valid phone number";
  }

  if (firsEnabled && !deliveryAddress.trim()) {
    errors.deliveryAddress = "Delivery address is required (FIRS)";
  }

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Invalid email format";
  }

  return errors;
};

export const validateRequiredFields = (
  storeValue: string,
  customerType: string,
  customerCode: string
): Record<string, string> => {
  const errors: Record<string, string> = {};

  if (!storeValue) errors.store = "Store is required";
  if (customerType !== "COD" && !customerCode) errors.customer = "Customer is required";

  return errors;
};