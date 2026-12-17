import { AppError } from "../utils/AppError.js";

const ALLOWED_LEDGER_TYPES = new Set(["", "all", "Contribution", "Expense"]);
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function validateLedgerQuery(query = {}) {
  const search = String(query.search || "").trim();
  const type = String(query.type || "").trim();
  const section = String(query.section || "").trim();
  const dateFrom = String(query.dateFrom || "").trim();
  const dateTo = String(query.dateTo || "").trim();
  const driveId = String(query.driveId || "").trim();

  if (!ALLOWED_LEDGER_TYPES.has(type)) {
    throw new AppError(400, `Invalid ledger type filter: ${type}`, "VALIDATION_ERROR");
  }
  if (dateFrom && !DATE_REGEX.test(dateFrom)) {
    throw new AppError(400, "dateFrom must be in YYYY-MM-DD format.", "VALIDATION_ERROR");
  }
  if (dateTo && !DATE_REGEX.test(dateTo)) {
    throw new AppError(400, "dateTo must be in YYYY-MM-DD format.", "VALIDATION_ERROR");
  }

  return { search, type, section, dateFrom, dateTo, driveId };
}

export function validateCreateContributionBody(body = {}) {
  const studentName = String(body.studentName || "").trim();
  const studentId = String(body.studentId || "").trim();
  const section = String(body.section || "Department").trim() || "Department";
  const purpose = String(body.purpose || "Departmental shirt").trim() || "Departmental shirt";
  const amount = Number(body.amount);
  const date = String(body.date || new Date().toISOString().slice(0, 10)).trim();
  const proofLabel = String(body.proofLabel || "").trim();
  const driveId = String(body.driveId || "").trim();

  if (!studentName) {
    throw new AppError(400, "Student name is required.", "VALIDATION_ERROR");
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new AppError(400, "Contribution amount must be a positive number.", "VALIDATION_ERROR");
  }
  if (!DATE_REGEX.test(date)) {
    throw new AppError(400, "Date must be in YYYY-MM-DD format.", "VALIDATION_ERROR");
  }

  return { studentName, studentId, section, purpose, amount, date, proofLabel, driveId };
}
