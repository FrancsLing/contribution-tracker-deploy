const SESSION_STORAGE_KEY = "psits-session";
const VALID_ROLES = new Set(["guest", "student", "officer", "admin"]);

let memorySession = null;

function normalizeRole(role) {
  if (typeof role !== "string") return "guest";
  const normalized = role.trim().toLowerCase();
  return VALID_ROLES.has(normalized) ? normalized : "guest";
}

function sanitizeSession(session) {
  if (!session || typeof session !== "object") return null;

  const token =
    typeof session.token === "string" && session.token.trim()
      ? session.token.trim()
      : null;
  const rawUser = session.user && typeof session.user === "object" ? session.user : null;

  if (!token && !rawUser) return null;

  const user = rawUser
    ? {
        id: rawUser.id ?? null,
        ...(typeof rawUser.username === "string" && rawUser.username
          ? { username: rawUser.username }
          : {}),
        fullName: typeof rawUser.fullName === "string" ? rawUser.fullName : "",
        email: typeof rawUser.email === "string" ? rawUser.email : "",
        studentId: typeof rawUser.studentId === "string" ? rawUser.studentId : "",
        section: typeof rawUser.section === "string" ? rawUser.section : "",
        role: normalizeRole(rawUser.role),
        verified: Boolean(rawUser.verified),
      }
    : null;

  return { token, user };
}

function dispatchSessionChange(session) {
  if (typeof window === "undefined" || typeof window.dispatchEvent !== "function") return;
  const EventConstructor = typeof CustomEvent === "function" ? CustomEvent : window.CustomEvent;
  if (typeof EventConstructor !== "function") return;
  window.dispatchEvent(new EventConstructor("psits:session-change", { detail: session }));
}

/**
 * Retrieve the active authenticated session from sessionStorage (or in-memory fallback).
 * Never fabricates a default or demo user.
 */
export function getSession() {
  let raw = null;
  let storageAvailable = false;

  try {
    if (typeof sessionStorage !== "undefined") {
      storageAvailable = true;
      raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    }
  } catch {
    return memorySession;
  }

  if (!storageAvailable) {
    return memorySession;
  }

  if (!raw) {
    memorySession = null;
    return null;
  }

  try {
    const parsedJson = JSON.parse(raw);
    const parsed = sanitizeSession(parsedJson);
    memorySession = parsed;
    return parsed;
  } catch {
    memorySession = null;
    return null;
  }
}

/**
 * Return the active bearer token, or null when unauthenticated.
 */
export function getSessionToken() {
  const session = getSession();
  return typeof session?.token === "string" && session.token ? session.token : null;
}

/**
 * Persist a sanitized session (token + non-secret user profile) and notify listeners.
 */
export function setSession(session) {
  const normalized = sanitizeSession(session);
  if (!normalized) {
    clearSession();
    return null;
  }

  memorySession = normalized;

  try {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(normalized));
    }
  } catch {
    // Keep in-memory fallback when sessionStorage is blocked or unavailable.
  }

  dispatchSessionChange(normalized);
  return normalized;
}

/**
 * Clear the active session from storage and memory, then notify listeners.
 */
export function clearSession() {
  memorySession = null;

  try {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // Ignore storage removal errors in restricted environments.
  }

  dispatchSessionChange(null);
}

/**
 * Return the current user role: "guest" | "student" | "officer" | "admin".
 */
export function getCurrentRole() {
  const session = getSession();
  return normalizeRole(session?.user?.role);
}

/**
 * Return true if the current user is an officer or admin.
 */
export function isOfficerOrAdmin() {
  const role = getCurrentRole();
  return role === "officer" || role === "admin";
}

/**
 * Return true if the current user is an admin.
 */
export function isAdmin() {
  return getCurrentRole() === "admin";
}
