import { requestJson } from "./apiClient";
import { endpoints, getApiMobileBaseUrl } from "../config/apiConfig";

export const listShopCustomers = async (shopcd: string, limit = 2000, offset = 0) => {
  return requestJson(endpoints.shopCustomersList(), { body: { shopcd, limit, offset }, baseUrl: getApiMobileBaseUrl() });
};

export const searchCustomers = async (term: string, limit = 50) => {
  return requestJson(endpoints.shopCustomersSearch(), { body: { term, limit }, baseUrl: getApiMobileBaseUrl() });
};

export const addShopCustomer = async (shopcd: string, customercd: string) => {
  return requestJson(endpoints.shopCustomersAdd(), { body: { shopcd, customercd }, baseUrl: getApiMobileBaseUrl() });
};

export const removeShopCustomer = async (shopcd: string, customercd: string) => {
  return requestJson(endpoints.shopCustomersRemove(), { body: { shopcd, customercd }, baseUrl: getApiMobileBaseUrl() });
};
