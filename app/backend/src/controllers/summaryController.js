import * as summaryService from "../services/summaryService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getSummary = asyncHandler(async (_req, res) => {
  const summary = await summaryService.getSummary();
  res.status(200).json(summary);
});
