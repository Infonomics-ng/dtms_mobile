// src/services/salesApi.js - UPDATED with auth
import { requestJson } from './apiClient';
import { endpoints, getApiBaseUrl } from '../config/apiConfig';


export const submitSale = async (saleData) => {
  try {
    const apiBaseUrl = getApiBaseUrl();
    console.log('📤 Sending sale to:', `${apiBaseUrl}${endpoints.sales()}`);

    const result = await requestJson(endpoints.sales(), {
      method: 'POST',
      body: saleData,
      baseUrl: apiBaseUrl,
      requiresAuth: true,
    });

    console.log('✅ Sale submitted successfully:', result);
    return result;
  } catch (error) {
    console.error('❌ Submit sale error:', error.message);
    throw error;
  }
};
