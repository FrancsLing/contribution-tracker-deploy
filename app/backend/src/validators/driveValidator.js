import { AppError } from "../utils/AppError.js";

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function validateDriveUpdateBody(body = {}) {
  const title = body.title !== undefined ? String(body.title).trim() : undefined;
  const purpose = body.purpose !== undefined ? String(body.purpose).trim() : undefined;
  const deadline = body.deadline !== undefined ? String(body.deadline).trim() : undefined;
  const period = body.period !== undefined ? String(body.period).trim() : undefined;
  const status = body.status !== undefined ? String(body.status).trim() : undefined;
  const subtitle = body.subtitle !== undefined ? String(body.subtitle).trim() : undefined;
  const startDate = body.startDate !== undefined ? String(body.startDate).trim() : undefined;
  const driveId = body.driveId !== undefined ? String(body.driveId).trim() : undefined;

  let targetAmount;
  if (body.targetAmount !== undefined) {
    targetAmount = Number(body.targetAmount);
    if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
      throw new AppError(400, "Target amount must be a positive number.", "VALIDATION_ERROR");
    }
  }

  if (title !== undefined && !title) {
    throw new AppError(400, "Drive title cannot be empty.", "VALIDATION_ERROR");
  }
  if (purpose !== undefined && !purpose) {
    throw new AppError(400, "Drive purpose cannot be empty.", "VALIDATION_ERROR");
  }
  if (deadline !== undefined && (!deadline || !DATE_REGEX.test(deadline))) {
    throw new AppError(400, "Deadline must be a valid YYYY-MM-DD date.", "VALIDATION_ERROR");
  }
  if (startDate !== undefined && startDate !== "" && !DATE_REGEX.test(startDate)) {
    throw new AppError(400, "Start date must be a valid YYYY-MM-DD date.", "VALIDATION_ERROR");
  }

  if (
    title === undefined &&
    purpose === undefined &&
    targetAmount === undefined &&
    deadline === undefined &&
    startDate === undefined &&
    period === undefined &&
    status === undefined &&
    subtitle === undefined
  ) {
    throw new AppError(400, "At least one collection drive field is required.", "VALIDATION_ERROR");
  }

  return {
    ...(driveId ? { driveId } : {}),
    ...(title !== undefined ? { title } : {}),
    ...(purpose !== undefined ? { purpose } : {}),
    ...(targetAmount !== undefined ? { targetAmount } : {}),
    ...(deadline !== undefined ? { deadline } : {}),
    ...(startDate !== undefined ? { startDate } : {}),
    ...(period !== undefined ? { period } : {}),
    ...(status !== undefined ? { status } : {}),
    ...(subtitle !== undefined ? { subtitle } : {}),
  };
}

export function validateCreateDriveBody(body = {}) {
  const title = String(body.title || "").trim();
  const purpose = String(body.purpose || "").trim();
  const deadline = String(body.deadline || "").trim();
  const startDate = String(body.startDate || "").trim();
  const period = body.period !== undefined ? String(body.period).trim() : undefined;
  const status = body.status !== undefined ? String(body.status).trim() : undefined;
  const subtitle = body.subtitle !== undefined ? String(body.subtitle).trim() : undefined;
  const targetAmount = Number(body.targetAmount);

  if (!title) {
    throw new AppError(400, "Drive title is required.", "VALIDATION_ERROR");
  }
  if (!purpose) {
    throw new AppError(400, "Drive purpose is required.", "VALIDATION_ERROR");
  }
  if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
    throw new AppError(400, "Target amount must be a positive number.", "VALIDATION_ERROR");
  }
  if (!deadline || !DATE_REGEX.test(deadline)) {
    throw new AppError(400, "Deadline must be a valid YYYY-MM-DD date.", "VALIDATION_ERROR");
  }
  if (startDate && !DATE_REGEX.test(startDate)) {
    throw new AppError(400, "Start date must be a valid YYYY-MM-DD date.", "VALIDATION_ERROR");
  }

  return {
    title,
    purpose,
    targetAmount,
    deadline,
    ...(startDate ? { startDate } : {}),
    ...(period ? { period } : {}),
    ...(status ? { status } : {}),
    ...(subtitle !== undefined ? { subtitle } : {}),
  };
}
