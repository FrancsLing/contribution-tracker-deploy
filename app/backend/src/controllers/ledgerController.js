import * as ledgerService from "../services/ledgerService.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  validateCreateContributionBody,
  validateLedgerQuery,
} from "../validators/ledgerValidator.js";

export const listLedger = asyncHandler(async (req, res) => {
  const filters = validateLedgerQuery(req.query);
  const items = await ledgerService.listLedger(filters);
  res.status(200).json(items);
});

export const createContribution = asyncHandler(async (req, res) => {
  const payload = validateCreateContributionBody(req.body);
  const contribution = await ledgerService.recordContribution(payload);
  res.status(201).json(contribution);
});

export const deleteContribution = asyncHandler(async (req, res) => {
  const result = await ledgerService.deleteContribution(req.params.id);
  res.status(200).json(result);
});
