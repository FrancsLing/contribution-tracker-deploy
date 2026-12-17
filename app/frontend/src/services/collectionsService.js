import { apiRequest } from "./apiClient.js";

const SELECTED_DRIVE_KEY = "psits-selected-drive-id";

export function getSelectedDriveId() {
  try {
    if (typeof localStorage !== "undefined") {
      return (localStorage.getItem(SELECTED_DRIVE_KEY) || "").trim();
    }
  } catch {
    // Ignore storage access errors.
  }
  return "";
}

export function setSelectedDriveId(driveId, { silent = false } = {}) {
  const normalized = String(driveId || "").trim();
  try {
    if (typeof localStorage !== "undefined") {
      if (normalized) {
        localStorage.setItem(SELECTED_DRIVE_KEY, normalized);
      } else {
        localStorage.removeItem(SELECTED_DRIVE_KEY);
      }
    }
  } catch {
    // Ignore storage access errors.
  }
  if (!silent && typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("psits:drive-changed", { detail: normalized }));
    window.dispatchEvent(new CustomEvent("psits:data-changed"));
  }
  return normalized;
}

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
export async function getDashboardSummary(driveId = getSelectedDriveId()) {
  const query = buildQueryString(driveId ? { driveId } : {});
  const data = await apiRequest(`/summary${query}`);
  return {
    drive: data?.drive ?? null,
    totals: data?.totals ?? {},
    sections: Array.isArray(data?.sections) ? data.sections : [],
    purposes: Array.isArray(data?.purposes) ? data.purposes : [],
  };
}

/**
 * List all configured collection drives/periods.
 */
export async function listCollectionDrives() {
  const data = await apiRequest("/collection-drives");
  return normalizeListResponse(data);
}

/**
 * Create a new collection period/drive.
 */
export async function createCollectionDrive(payload) {
  return apiRequest("/collection-drives", {
    method: "POST",
    body: payload,
  });
}

/**
 * Delete a collection period and all its scoped records.
 */
export async function deleteCollectionDrive(driveId) {
  if (!driveId) {
    throw new TypeError("driveId is required.");
  }
  return apiRequest(`/collection-drives/${encodeURIComponent(String(driveId))}`, {
    method: "DELETE",
  });
}

/**
 * Fetch active collection drive configuration.
 */
export async function getCollectionDrive(driveId = getSelectedDriveId()) {
  const query = buildQueryString(driveId ? { driveId } : {});
  return apiRequest(`/collection-drive${query}`);
}

/**
 * Create or update the active collection drive target and deadline.
 */
export async function updateCollectionDrive(payload) {
  const driveId = payload?.driveId ?? getSelectedDriveId();
  return apiRequest("/collection-drive", {
    method: "PUT",
    body: {
      ...payload,
      ...(driveId ? { driveId } : {}),
    },
  });
}

/**
 * List members/students with optional filters (search, section, status, sort).
 */
export async function listMembers(filters = {}) {
  const driveId = filters.driveId ?? getSelectedDriveId();
  const data = await apiRequest(`/members${buildQueryString({ ...filters, driveId })}`);
  return normalizeListResponse(data);
}

/**
 * Register or add a member remittance record.
 */
export async function createMember(payload) {
  const driveId = payload?.driveId ?? getSelectedDriveId();
  return apiRequest("/members", {
    method: "POST",
    body: {
      ...payload,
      ...(driveId ? { driveId } : {}),
    },
  });
}

/**
 * Delete a member remittance record by ID.
 */
export async function deleteMember(memberId) {
  if (!memberId) {
    throw new TypeError("memberId is required.");
  }
  return apiRequest(`/members/${encodeURIComponent(String(memberId))}`, {
    method: "DELETE",
  });
}

/**
 * List contribution and expense ledger transactions with optional filters.
 */
export async function listLedgerTransactions(filters = {}) {
  const driveId = filters.driveId ?? getSelectedDriveId();
  const data = await apiRequest(`/ledger${buildQueryString({ ...filters, driveId })}`);
  return normalizeListResponse(data);
}

/**
 * Record a student contribution transaction.
 */
export async function createContribution(payload) {
  const driveId = payload?.driveId ?? getSelectedDriveId();
  return apiRequest("/contributions", {
    method: "POST",
    body: {
      ...payload,
      ...(driveId ? { driveId } : {}),
    },
  });
}

/**
 * Delete a student contribution transaction by ID.
 */
export async function deleteContribution(contributionId) {
  if (!contributionId) {
    throw new TypeError("contributionId is required.");
  }
  return apiRequest(`/contributions/${encodeURIComponent(String(contributionId))}`, {
    method: "DELETE",
  });
}

/**
 * List liquidation expenses with optional filters.
 */
export async function listExpenses(filters = {}) {
  const driveId = filters.driveId ?? getSelectedDriveId();
  const data = await apiRequest(`/expenses${buildQueryString({ ...filters, driveId })}`);
  return normalizeListResponse(data);
}

/**
 * Record an expense with optional receipt upload (supports JSON object or FormData).
 */
export async function createExpense(payload) {
  const driveId = getSelectedDriveId();
  if (typeof FormData !== "undefined" && payload instanceof FormData) {
    if (driveId && !payload.has("driveId")) {
      payload.append("driveId", driveId);
    }
    return apiRequest("/expenses", {
      method: "POST",
      body: payload,
    });
  }
  const resolvedDriveId = payload?.driveId ?? driveId;
  return apiRequest("/expenses", {
    method: "POST",
    body: {
      ...payload,
      ...(resolvedDriveId ? { driveId: resolvedDriveId } : {}),
    },
  });
}

/**
 * Delete an expense record by ID.
 */
export async function deleteExpense(expenseId) {
  if (!expenseId) {
    throw new TypeError("expenseId is required.");
  }
  return apiRequest(`/expenses/${encodeURIComponent(String(expenseId))}`, {
    method: "DELETE",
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
