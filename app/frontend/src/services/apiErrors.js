/**
 * Error thrown when the backend API is unreachable, offline, or answered via a static 404 page.
 */
export class ApiOfflineError extends Error {
  constructor(message = "API server is unreachable.", cause) {
    super(message);
    this.name = "ApiOfflineError";
    this.isOffline = true;
    if (cause !== undefined) {
      this.cause = cause;
    }
  }
}

/**
 * Error thrown when the backend responds with a non-2xx JSON/API error status.
 */
export class ApiHttpError extends Error {
  constructor(status, data = null, message) {
    super(message || data?.message || data?.error || `Request failed (${status})`);
    this.name = "ApiHttpError";
    this.status = status;
    this.data = data;
  }
}
