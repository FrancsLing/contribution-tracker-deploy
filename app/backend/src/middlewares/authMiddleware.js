import * as authService from "../services/authService.js";
import { AppError } from "../utils/AppError.js";

export function extractBearerToken(req) {
  const header = req.headers?.authorization;
  if (typeof header !== "string") return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

export async function optionalAuth(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (token) {
      const user = await authService.authenticateToken(token);
      if (user) {
        req.user = user;
        req.token = token;
      }
    }
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAuth(req, _res, next) {
  if (!req.user) {
    return next(new AppError(401, "Authentication required.", "UNAUTHORIZED"));
  }
  return next();
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, "Authentication required.", "UNAUTHORIZED"));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(403, "Officer or administrator access required.", "FORBIDDEN")
      );
    }
    return next();
  };
}
