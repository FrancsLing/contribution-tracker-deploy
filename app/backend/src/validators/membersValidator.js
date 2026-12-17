import { AppError } from "../utils/AppError.js";

const ALLOWED_STATUSES = new Set(["", "all", "Paid", "Partial", "Unpaid", "Late / Missing"]);
const ALLOWED_SORTS = new Set(["", "section-asc", "section-desc", "name", "amount"]);

export function validateMembersQuery(query = {}) {
  const search = String(query.search || "").trim();
  const section = String(query.section || "").trim();
  const status = String(query.status || "").trim();
  const sort = String(query.sort || "").trim();
  const driveId = String(query.driveId || "").trim();

  if (!ALLOWED_STATUSES.has(status)) {
    throw new AppError(400, `Invalid member status filter: ${status}`, "VALIDATION_ERROR");
  }
  if (!ALLOWED_SORTS.has(sort)) {
    throw new AppError(400, `Invalid sort mode: ${sort}`, "VALIDATION_ERROR");
  }

  return { search, section, status, sort, driveId };
}

export function validateCreateMemberBody(body = {}) {
  const fullName = String(body.fullName || "").trim();
  const studentId = String(body.studentId || "").trim();
  const section = String(body.section || "").trim();
  const driveId = String(body.driveId || "").trim();

  if (!fullName || !studentId || !section) {
    throw new AppError(
      400,
      "Full name, student ID, and section are required.",
      "VALIDATION_ERROR"
    );
  }

  let targetAmount;
  if (body.targetAmount !== undefined && body.targetAmount !== "") {
    targetAmount = Number(body.targetAmount);
    if (!Number.isFinite(targetAmount) || targetAmount < 0) {
      throw new AppError(400, "Target amount must be zero or positive.", "VALIDATION_ERROR");
    }
  }

  const paidAmount =
    body.paidAmount !== undefined && body.paidAmount !== "" ? Number(body.paidAmount) : 0;
  if (!Number.isFinite(paidAmount) || paidAmount < 0) {
    throw new AppError(400, "Paid amount must be zero or positive.", "VALIDATION_ERROR");
  }

  return { fullName, studentId, section, targetAmount, paidAmount, driveId };
}
