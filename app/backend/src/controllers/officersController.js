import * as officersService from "../services/officersService.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  validateDecisionRequest,
  validateVerifyOfficerBody,
} from "../validators/officersValidator.js";

export const listRequests = asyncHandler(async (_req, res) => {
  const requests = await officersService.listRequests();
  res.status(200).json(requests);
});

export const decideRequest = asyncHandler(async (req, res) => {
  const { id, status } = validateDecisionRequest(req.params, req.body);
  const updated = await officersService.decideRequest(id, status);
  res.status(200).json(updated);
});

export const verifyOfficer = asyncHandler(async (req, res) => {
  const payload = validateVerifyOfficerBody(req.body);
  const requestItem = await officersService.verifyOfficer(payload);
  res.status(201).json(requestItem);
});
