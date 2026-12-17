import { AppError } from "../utils/AppError.js";

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function validateDriveUpdateBody(body = {}) {
  const title = body.title !== undefined ? String(body.title).trim() : undefined;
  const purpose = body.purpose !== undefined ? String(body.purpose).trim() : undefined;
  const deadline = body.deadline !== undefined ? String(body.deadline).trim() : undefined;
  const period = body.period !== undefined ? String(body.period).trim() : undefined;
  const status = body.status !== undefined ? String(body.status).trim() : undefined;
  const subtitle = body.subtitle !== undefined ? String(body.subtitle).trim() : undefined;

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

  if (
    title === undefined &&
    purpose === undefined &&
    targetAmount === undefined &&
    deadline === undefined &&
    period === undefined &&
    status === undefined &&
    subtitle === undefined
  ) {
    throw new AppError(400, "At least one collection drive field is required.", "VALIDATION_ERROR");
  }

  return {
    ...(title !== undefined ? { title } : {}),
    ...(purpose !== undefined ? { purpose } : {}),
    ...(targetAmount !== undefined ? { targetAmount } : {}),
    ...(deadline !== undefined ? { deadline } : {}),
    ...(period !== undefined ? { period } : {}),
    ...(status !== undefined ? { status } : {}),
    ...(subtitle !== undefined ? { subtitle } : {}),
  };
}
