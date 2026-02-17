import { requestJson } from "./apiClient";
import { endpoints, getApiBaseUrl } from "../config/apiConfig";

export const fetchDealerGrnList = async (qryformData: any = { decoratedCols: [] }) => {
  return requestJson(endpoints.dealerGrnList(), {
    method: "POST",
    body: { qryformData, action: "DealerGRN" },
    baseUrl: getApiBaseUrl(),
  });
};

export const receiveTradeGrn = async (payload: any) => {
  return requestJson(endpoints.receiveTradeGrn(), {
    method: "POST",
    body: payload,
    baseUrl: getApiBaseUrl(),
  });
};
