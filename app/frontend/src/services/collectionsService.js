import { apiRequest } from "./apiClient.js";

function buildQueryString(filters = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value === undefined || value === null || value === "") continue;
    params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

function normalizeListResponse(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  return [];
}

/**
 * Fetch aggregated dashboard summary ({ drive, totals, sections, purposes }).
 */
export async function getDashboardSummary() {
  const data = await apiRequest("/summary");
  return {
    drive: data?.drive ?? null,
    totals: data?.totals ?? {},
    sections: Array.isArray(data?.sections) ? data.sections : [],
    purposes: Array.isArray(data?.purposes) ? data.purposes : [],
  };
}

/**
 * Fetch active collection drive configuration.
 */
export async function getCollectionDrive() {
  return apiRequest("/collection-drive");
}

/**
 * Create or update the active collection drive target and deadline.
 */
export async function updateCollectionDrive(payload) {
  return apiRequest("/collection-drive", {
    method: "PUT",
    body: payload,
  });
}

/**
 * List members/students with optional filters (search, section, status, sort).
 */
export async function listMembers(filters = {}) {
  const data = await apiRequest(`/members${buildQueryString(filters)}`);
  return normalizeListResponse(data);
}

/**
 * Register or add a member remittance record.
 */
export async function createMember(payload) {
  return apiRequest("/members", {
    method: "POST",
    body: payload,
  });
}

/**
 * List contribution and expense ledger transactions with optional filters.
 */
export async function listLedgerTransactions(filters = {}) {
  const data = await apiRequest(`/ledger${buildQueryString(filters)}`);
  return normalizeListResponse(data);
}

/**
 * Record a student contribution transaction.
 */
export async function createContribution(payload) {
  return apiRequest("/contributions", {
    method: "POST",
    body: payload,
  });
}

/**
 * List liquidation expenses with optional filters.
 */
export async function listExpenses(filters = {}) {
  const data = await apiRequest(`/expenses${buildQueryString(filters)}`);
  return normalizeListResponse(data);
}

/**
 * Record an expense with optional receipt upload (supports JSON object or FormData).
 */
export async function createExpense(payload) {
  return apiRequest("/expenses", {
    method: "POST",
    body: payload,
  });
}

/**
 * List pending and historical officer authorization requests.
 */
export async function listOfficerRequests() {
  const data = await apiRequest("/officers/requests");
  return normalizeListResponse(data);
}

/**
 * Approve or decline an officer authorization request.
 */
export async function decideOfficerRequest(requestId, status) {
  if (!requestId) {
    throw new TypeError("requestId is required.");
  }
  return apiRequest(`/officers/requests/${encodeURIComponent(String(requestId))}`, {
    method: "PATCH",
    body: { status },
  });
}

/**
 * Submit a new officer verification request or invitation.
 */
export async function submitOfficerVerification(payload) {
  return apiRequest("/officers/verify", {
    method: "POST",
    body: payload,
  });
}
