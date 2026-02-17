export const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const formatCurrency = (amount: number): string => {
  return `₦${amount.toLocaleString()}`;
};

export const formatCurrencyNoSymbol = (amount: number): string => {
  return amount.toLocaleString();
};

export const formatCurrencyCompact = (amount: number): string => {
  const sign = amount < 0 ? "-" : "";
  const value = Math.abs(amount || 0);
  const formatUnit = (num: number, unit: string) => {
    const decimals = num >= 10 ? 0 : 1;
    const rounded = num.toFixed(decimals).replace(/\.0$/, "");
    return `${sign}₦${rounded}${unit}`;
  };
  if (value >= 1_000_000_000) return formatUnit(value / 1_000_000_000, "B");
  if (value >= 1_000_000) return formatUnit(value / 1_000_000, "M");
  if (value >= 1_000) return formatUnit(value / 1_000, "K");
  return `${sign}₦${value.toLocaleString()}`;
};

export const formatTime = (date: Date): string => {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

export const getCustomerTypeLabel = (type: string): string => {
  switch (type) {
    case "REGISTERED": return "Registered";
    case "COD": return "Cash on Delivery";
    default: return type;
  }
};

export const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength - 3) + "...";
};
