import * as driveService from "../services/driveService.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  validateCreateDriveBody,
  validateDriveUpdateBody,
} from "../validators/driveValidator.js";

export const listCollectionDrives = asyncHandler(async (_req, res) => {
  const drives = await driveService.listCollectionDrives();
  res.status(200).json(drives);
});

export const getCollectionDrive = asyncHandler(async (req, res) => {
  const drive = await driveService.getCollectionDrive(req.query.driveId);
  res.status(200).json(drive || {});
});

export const createCollectionDrive = asyncHandler(async (req, res) => {
  const payload = validateCreateDriveBody(req.body);
  const created = await driveService.createCollectionDrive(payload);
  res.status(201).json(created);
});

export const updateCollectionDrive = asyncHandler(async (req, res) => {
  const updates = validateDriveUpdateBody(req.body);
  const updated = await driveService.updateCollectionDrive(updates, req.query.driveId);
  res.status(200).json(updated);
});

export const updateCollectionDriveById = asyncHandler(async (req, res) => {
  const updates = validateDriveUpdateBody(req.body);
  const updated = await driveService.updateCollectionDrive(updates, req.params.id);
  res.status(200).json(updated);
});

export const deleteCollectionDrive = asyncHandler(async (req, res) => {
  const result = await driveService.deleteCollectionDrive(req.params.id);
  res.status(200).json(result);
});
