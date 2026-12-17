import { AppError } from "../utils/AppError.js";
import { isValidEmail } from "./authValidator.js";

const DECISION_STATUS_MAP = {
  approved: "approved",
  rejected: "rejected",
  declined: "rejected",
};

export function validateDecisionRequest(params = {}, body = {}) {
  const id = String(params.id || "").trim();
  if (!id) {
    throw new AppError(400, "Officer request ID is required.", "VALIDATION_ERROR");
  }

  const rawStatus = String(body.status || "").trim().toLowerCase();
  const normalizedStatus = DECISION_STATUS_MAP[rawStatus];
  if (!normalizedStatus) {
    throw new AppError(
      400,
      'Decision status must be "approved", "rejected", or "declined".',
      "VALIDATION_ERROR"
    );
  }

  return { id, status: normalizedStatus };
}

export function validateVerifyOfficerBody(body = {}) {
  const email = String(body.email || "").trim();
  if (!isValidEmail(email)) {
    throw new AppError(400, "A valid officer email is required.", "VALIDATION_ERROR");
  }

  const verificationCode = String(body.verificationCode || "").trim();
  const role = String(body.position || body.role || "Officer").trim() || "Officer";
  const fullName = String(body.fullName || "").trim();
  const section = String(body.section || "Department").trim() || "Department";

  return { email, verificationCode, role, fullName, section };
}
