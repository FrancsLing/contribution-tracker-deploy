import * as driveService from "../services/driveService.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateDriveUpdateBody } from "../validators/driveValidator.js";

export const getCollectionDrive = asyncHandler(async (_req, res) => {
  const drive = await driveService.getCollectionDrive();
  res.status(200).json(drive);
});

export const updateCollectionDrive = asyncHandler(async (req, res) => {
  const updates = validateDriveUpdateBody(req.body);
  const updated = await driveService.updateCollectionDrive(updates);
  res.status(200).json(updated);
});
