import { AppError } from "../utils/AppError.js";

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function validateExpensesQuery(query = {}) {
  const search = String(query.search || "").trim();
  const purpose = String(query.purpose || "").trim();
  const section = String(query.section || "").trim();
  const dateFrom = String(query.dateFrom || "").trim();
  const dateTo = String(query.dateTo || "").trim();
  const driveId = String(query.driveId || "").trim();

  if (dateFrom && !DATE_REGEX.test(dateFrom)) {
    throw new AppError(400, "dateFrom must be in YYYY-MM-DD format.", "VALIDATION_ERROR");
  }
  if (dateTo && !DATE_REGEX.test(dateTo)) {
    throw new AppError(400, "dateTo must be in YYYY-MM-DD format.", "VALIDATION_ERROR");
  }

  return { search, purpose, section, dateFrom, dateTo, driveId };
}

export function validateCreateExpenseBody(body = {}) {
  const title = String(body.title || "").trim();
  const purpose = String(body.purpose || "").trim();
  const section = String(body.section || "Department").trim() || "Department";
  const amount = Number(body.amount);
  const date = String(body.date || new Date().toISOString().slice(0, 10)).trim();
  const proofLabel = String(body.proofLabel || "").trim();
  const proofUrl = String(body.proofUrl || "").trim();
  const proofType = String(body.proofType || "").trim();
  const driveId = String(body.driveId || "").trim();

  if (!title) {
    throw new AppError(400, "Expense title is required.", "VALIDATION_ERROR");
  }
  if (!purpose) {
    throw new AppError(400, "Expense purpose is required.", "VALIDATION_ERROR");
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new AppError(400, "Expense amount must be a positive number.", "VALIDATION_ERROR");
  }
  if (!DATE_REGEX.test(date)) {
    throw new AppError(400, "Date must be in YYYY-MM-DD format.", "VALIDATION_ERROR");
  }

  return { title, purpose, section, amount, date, proofLabel, proofUrl, proofType, driveId };
}
