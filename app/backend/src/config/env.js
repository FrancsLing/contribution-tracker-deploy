import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BACKEND_ROOT = path.resolve(__dirname, "../..");
const APP_ROOT = path.resolve(BACKEND_ROOT, "..");

let overriddenJsonServerUrl = null;

function normalizeUrl(url) {
  return String(url || "").trim().replace(/\/+$/, "");
}

function parsePort(rawValue, defaultPort) {
  if (rawValue === undefined || rawValue === null || rawValue === "") {
    return defaultPort;
  }
  const parsed = Number(rawValue);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : defaultPort;
}

export function getJsonServerUrl() {
  if (overriddenJsonServerUrl) {
    return overriddenJsonServerUrl;
  }
  return normalizeUrl(process.env.JSON_SERVER_URL || "http://127.0.0.1:3001");
}

export function setJsonServerUrl(url) {
  overriddenJsonServerUrl = url ? normalizeUrl(url) : null;
}

export const config = {
  get PORT() {
    return parsePort(process.env.PORT, 3000);
  },
  get HOST() {
    return String(process.env.HOST || "0.0.0.0").trim() || "0.0.0.0";
  },
  get JSON_SERVER_PORT() {
    return parsePort(process.env.JSON_SERVER_PORT, 3001);
  },
  get JSON_SERVER_URL() {
    return getJsonServerUrl();
  },
  get AUTO_START_JSON_SERVER() {
    return process.env.AUTO_START_JSON_SERVER ?? "true";
  },
  get DB_FILE_PATH() {
    if (process.env.DB_FILE_PATH) {
      return path.resolve(process.env.DB_FILE_PATH);
    }
    return path.join(APP_ROOT, "data", "json_data", "db.json");
  },
  get UPLOADS_DIR() {
    if (process.env.UPLOADS_DIR) {
      return path.resolve(process.env.UPLOADS_DIR);
    }
    return path.join(APP_ROOT, "data", "uploads");
  },
  get RECEIPTS_DIR() {
    return path.join(this.UPLOADS_DIR, "receipts");
  },
  get FRONTEND_DIR() {
    if (process.env.FRONTEND_DIR) {
      return path.resolve(process.env.FRONTEND_DIR);
    }
    return path.join(APP_ROOT, "frontend");
  },
  get NODE_ENV() {
    return process.env.NODE_ENV || "development";
  },
  get isProduction() {
    return (process.env.NODE_ENV || "development") === "production";
  },
};
