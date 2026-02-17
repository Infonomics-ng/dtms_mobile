import { requestJson } from "./apiClient";
import { endpoints, getApiMobileBaseUrl } from "../config/apiConfig";

export const searchProducts = async (term: string, limit = 50) => {
  return requestJson(endpoints.productSearch(), { body: { term, limit }, baseUrl: getApiMobileBaseUrl() });
};
