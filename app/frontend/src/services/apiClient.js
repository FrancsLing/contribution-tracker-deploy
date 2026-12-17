import { ApiHttpError, ApiOfflineError } from "./apiErrors.js";
import { getSessionToken } from "./sessionService.js";

export { ApiHttpError, ApiOfflineError };

export const DEFAULT_API_BASE_URL = "http://localhost:3000/api";

function getSameOriginApiBaseUrl() {
  if (typeof window === "undefined" || !window.location) return "";
  const { protocol, origin } = window.location;
  if (protocol !== "http:" && protocol !== "https:") return "";
  return `${origin}/api`;
}

/**
 * Resolve the API base URL from window.PSITS_API_BASE_URL, <meta name="psits-api-base">,
 * the page's own origin (so port-forwarded / LAN / tunnel URLs work), or DEFAULT_API_BASE_URL.
 */
export function getApiBaseUrl() {
  const windowUrl =
    typeof window !== "undefined" && typeof window.PSITS_API_BASE_URL === "string"
      ? window.PSITS_API_BASE_URL.trim()
      : "";

  const metaUrl =
    !windowUrl && typeof document !== "undefined"
      ? (document.querySelector?.('meta[name="psits-api-base"]')?.getAttribute?.("content") || "").trim()
      : "";

  const resolved = windowUrl || metaUrl || getSameOriginApiBaseUrl() || DEFAULT_API_BASE_URL;
  return resolved.replace(/\/+$/, "");
}

function hasHeader(headers, targetName) {
  const lower = targetName.toLowerCase();
  return Object.keys(headers).some(key => key.toLowerCase() === lower);
}

function isNetworkFailure(error) {
  if (error instanceof TypeError || error?.name === "TypeError") return true;
  const message = typeof error?.message === "string" ? error.message : "";
  return /network|offline|failed to fetch|fetch failed|econnrefused|enotfound|connection/i.test(message);
}

function isJsonContentType(contentType) {
  return contentType.includes("application/json") || contentType.includes("+json");
}

function isPlainJsonBody(body) {
  if (body === null || typeof body !== "object") return false;
  if (typeof FormData !== "undefined" && body instanceof FormData) return false;
  if (typeof Blob !== "undefined" && body instanceof Blob) return false;
  if (typeof URLSearchParams !== "undefined" && body instanceof URLSearchParams) return false;
  if (typeof ArrayBuffer !== "undefined" && (body instanceof ArrayBuffer || ArrayBuffer.isView(body))) {
    return false;
  }
  return true;
}

async function parseResponseBody(response) {
  if (response.status === 204) return null;

  if (typeof response.text === "function") {
    const text = await response.text();
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch {
      return { message: text };
    }
  }

  if (typeof response.json === "function") {
    try {
      return await response.json();
    } catch {
      return null;
    }
  }

  return null;
}

/**
 * Execute an HTTP request against the configured PSITS API base URL.
 * Attaches bearer token auth when present and maps offline/gateway/static-404 failures to ApiOfflineError.
 */
export async function apiRequest(path, { method = "GET", body, headers = {}, signal } = {}) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  if (typeof fetch !== "function") {
    throw new ApiOfflineError("Fetch API is unavailable in this environment.");
  }

  const url = `${getApiBaseUrl()}${normalizedPath}`;

  const requestHeaders = { ...headers };
  if (!hasHeader(requestHeaders, "Accept")) {
    requestHeaders.Accept = "application/json";
  }

  const token = getSessionToken();
  if (token && !hasHeader(requestHeaders, "Authorization")) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  let requestBody;
  if (body !== undefined && body !== null) {
    if (isPlainJsonBody(body)) {
      requestBody = JSON.stringify(body);
      if (!hasHeader(requestHeaders, "Content-Type")) {
        requestHeaders["Content-Type"] = "application/json";
      }
    } else {
      requestBody = body;
    }
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: requestBody,
      signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw error;
    }
    if (isNetworkFailure(error)) {
      throw new ApiOfflineError("Unable to reach the PSITS API server.", error);
    }
    throw error;
  }

  if (response.status === 502 || response.status === 503 || response.status === 504) {
    throw new ApiOfflineError(`API server unavailable (${response.status}).`);
  }

  const contentType = (response.headers?.get?.("content-type") || "").toLowerCase();
  if (response.status === 404 && !isJsonContentType(contentType)) {
    throw new ApiOfflineError("API endpoint returned a non-JSON 404 response.");
  }

  const data = await parseResponseBody(response);
  if (!response.ok) {
    throw new ApiHttpError(response.status, data);
  }

  return data;
}
