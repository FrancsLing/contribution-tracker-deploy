import { getJsonServerUrl } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

export async function requestJsonServer(resourcePath, { method = "GET", body } = {}) {
  const normalizedPath = resourcePath.startsWith("/") ? resourcePath : `/${resourcePath}`;
  const url = `${getJsonServerUrl()}${normalizedPath}`;
  const headers = { Accept: "application/json" };
  const options = { method, headers };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(url, options);
  } catch (error) {
    throw new AppError(503, "Database service is unavailable.", "DB_UNAVAILABLE", error?.message);
  }

  if (response.status === 404) {
    return null;
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    throw new AppError(
      response.status >= 500 ? 502 : response.status,
      (data && typeof data === "object" && (data.message || data.error)) ||
        `Database request failed (${response.status}).`,
      "DB_REQUEST_FAILED"
    );
  }

  return data;
}
