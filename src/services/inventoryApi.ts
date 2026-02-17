import { requestJson } from "./apiClient";
import { endpoints, getApiMobileBaseUrl } from "../config/apiConfig";

export const refreshInventoryItem = async (shopcd: string, locationcd: string, itemcd: string) => {
  return requestJson(endpoints.inventoryItem(), { body: { shopcd, locationcd, itemcd }, baseUrl: getApiMobileBaseUrl() });
};

export const searchInventory = async (
  shopcd: string,
  locationcd: string,
  term: string,
  limit: number = 50
) => {
  return requestJson(endpoints.inventorySearch(), { body: { shopcd, locationcd, term, limit }, baseUrl: getApiMobileBaseUrl() });
};
