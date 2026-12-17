import { AppError } from "../utils/AppError.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;

export function isValidEmail(email) {
  return EMAIL_REGEX.test(String(email || "").trim());
}

export function validatePasswordStrength(password) {
  const value = String(password ?? "");
  return (
    value.length >= 8 &&
    /[A-Z]/.test(value) &&
    /[a-z]/.test(value) &&
    /\d/.test(value)
  );
}

export function validateRegisterBody(body = {}) {
  const fullName = String(body.fullName || "").trim();
  const email = String(body.email || "").trim();
  const studentId = String(body.studentId || "").trim();
  const section = String(body.section || "").trim();
  const password = String(body.password ?? "");

  if (!fullName) {
    throw new AppError(400, "Full name is required.", "VALIDATION_ERROR");
  }
  if (!isValidEmail(email)) {
    throw new AppError(400, "Please enter a valid email address.", "VALIDATION_ERROR");
  }
  if (!section) {
    throw new AppError(400, "Section is required.", "VALIDATION_ERROR");
  }
  if (!validatePasswordStrength(password)) {
    throw new AppError(
      400,
      "Password must have at least 8 characters, an uppercase letter, a lowercase letter, and a number.",
      "VALIDATION_ERROR"
    );
  }

  return { fullName, email, studentId, section, password };
}

export function validateLoginBody(body = {}) {
  const identifier = String(body.identifier ?? body.email ?? "").trim();
  const password = String(body.password ?? "");

  if (!identifier) {
    throw new AppError(400, "Email, username, or student ID is required.", "VALIDATION_ERROR");
  }
  if (!password) {
    throw new AppError(400, "Password is required.", "VALIDATION_ERROR");
  }

  return { identifier, password };
}
