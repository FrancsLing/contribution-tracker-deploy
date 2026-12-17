import { ApiHttpError, ApiOfflineError, apiRequest } from "./apiClient.js";
import { clearSession, setSession } from "./sessionService.js";

/**
 * Register a new PSITS member account. Stores session if the backend returns { token, user }.
 */
export async function registerUser({ fullName, email, studentId, section, password }) {
  const data = await apiRequest("/auth/register", {
    method: "POST",
    body: { fullName, email, studentId, section, password },
  });

  if (data?.token && data?.user) {
    setSession({ token: data.token, user: data.user });
  }

  return data;
}

/**
 * Authenticate an existing user by email or student ID/username. Stores session when { token, user } is returned.
 */
export async function loginUser({ identifier, password }) {
  const data = await apiRequest("/auth/login", {
    method: "POST",
    body: { identifier, password },
  });

  if (data?.token && data?.user) {
    setSession({ token: data.token, user: data.user });
  }

  return data;
}

/**
 * Sign out on the server (best-effort) and always clear the local session.
 */
export async function logoutUser() {
  try {
    await apiRequest("/auth/logout", { method: "POST" });
  } catch (error) {
    if (!(error instanceof ApiOfflineError || error instanceof ApiHttpError)) {
      throw error;
    }
  } finally {
    clearSession();
  }
}
