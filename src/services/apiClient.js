import { showMessage } from "./messageService";
import { getApiBaseUrl } from "../config/apiConfig";

let getToken = () => null;
let onUnauthorized = async () => {};
let sessionExpired = false;
let sessionExpiredNotified = false;

export const setAuthTokenProvider = (fn) => {
  getToken = typeof fn === "function" ? fn : () => null;
};

export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = typeof fn === "function" ? fn : async () => {};
};

export const resetSessionExpired = () => {
  sessionExpired = false;
  sessionExpiredNotified = false;
};

const readCauseMessage = (value) => {
  if (!value) return undefined;
  if (typeof value === "string") return value;
  if (typeof value === "object" && typeof value.message === "string") return value.message;
  return undefined;
};

export const errorToDebugObject = (error) => {
  const err = error || {};
  return {
    name: err.name || "Error",
    message: err.message || String(err),
    status: typeof err.status === "number" ? err.status : undefined,
    requestUrl: err.requestUrl,
    code: err.code,
    cause: readCauseMessage(err.cause),
    stack: err.stack,
  };
};

export const stringifyError = (error) => {
  try {
    return JSON.stringify(errorToDebugObject(error), null, 2);
  } catch {
    return String(error?.message || error || "Unknown error");
  }
};

const parseBody = async (response) => {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const isRetryableError = (error) => {
  if (!error) return true;
  const status = error.status;
  const message = String(error.message || "").toLowerCase();
  if (message.includes("session has expired") || message.includes("not authenticated")) return false;
  if (typeof status === "number") {
    if (status === 401) return false;
    if (status >= 400 && status < 500 && status !== 408 && status !== 429) return false;
    return true;
  }
  return true;
};

/**
 * @param {string} path
 * @param {{
 *  method?: string,
 *  body?: any,
 *  baseUrl?: string,
 *  requiresAuth?: boolean,
 *  notify?: boolean,
 *  title?: string
 * }} [options]
 */
export const requestJson = async (
  path,
  {
    method = "POST",
    body,
    baseUrl = getApiBaseUrl(),
    requiresAuth = true,
    notify = false,
    title,
  } = {}
) => {
  if (sessionExpired) {
    throw new Error("Session has expired!");
  }
  const headers = { "Content-Type": "application/json" };

  if (requiresAuth) {
    const token = getToken();
    if (!token) {
      throw new Error("Not authenticated. Please login again.");
    }
    headers.Authorization = `Bearer ${token}`;
  }

  const requestUrl = `${baseUrl}${path}`;
  let response;
  try {
    response = await fetch(requestUrl, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    const err = new Error(error?.message || "Network request failed");
    err.requestUrl = requestUrl;
    err.cause = error;
    err.debug = errorToDebugObject({ ...error, requestUrl });
    throw err;
  }

  const data = await parseBody(response);
  const message =
    data?.message ||
    data?.error ||
    data?.msg ||
    (typeof data === "string" ? data : "");

  if (response.status === 401 || String(message).toLowerCase().includes("jwt")) {
    sessionExpired = true;
    await onUnauthorized();
    if (!sessionExpiredNotified) {
      sessionExpiredNotified = true;
      showMessage({ title: "Session Expired", message: "Session has expired!" });
    }
    throw new Error("Session has expired!");
  }

  if (!response.ok) {
    const errMsg = message || `Server error: ${response.status}`;
    if (notify) {
      showMessage({ title: title || "Error", message: errMsg });
    }
    const err = new Error(errMsg);
    err.status = response.status;
    err.requestUrl = requestUrl;
    err.debug = errorToDebugObject(err);
    throw err;
  }

  return data;
};

/**
 * Retry wrapper for requestJson with exponential backoff and jitter.
 * @param {string} path
 * @param {object} options
 * @param {{
 *  retries?: number,
 *  baseDelayMs?: number,
 *  maxDelayMs?: number,
 *  jitter?: number,
 *  onRetry?: (info: { attempt: number, retries: number, waitMs: number, error: unknown, path: string }) => void
 * }} retryOptions
 */
export const requestJsonWithRetry = async (
  path,
  options = {},
  retryOptions = {}
) => {
  const {
    retries = 3,
    baseDelayMs = 1000,
    maxDelayMs = 30000,
    jitter = 0.2,
    onRetry,
  } = retryOptions;

  let attempt = 0;
  let lastError = null;
  while (attempt <= retries) {
    try {
      return await requestJson(path, options);
    } catch (error) {
      lastError = error;
      if (!isRetryableError(error) || attempt === retries) {
        throw error;
      }
      const expDelay = Math.min(maxDelayMs, baseDelayMs * Math.pow(2, attempt));
      const jitterAmount = expDelay * jitter * (Math.random() * 2 - 1);
      const waitMs = Math.max(0, Math.round(expDelay + jitterAmount));
      if (typeof onRetry === "function") {
        onRetry({ attempt: attempt + 1, retries, waitMs, error, path });
      }
      await sleep(waitMs);
      attempt += 1;
    }
  }
  throw lastError || new Error("Request failed after retries");
};
