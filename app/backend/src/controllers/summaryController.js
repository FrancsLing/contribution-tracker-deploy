import * as summaryService from "../services/summaryService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getSummary = asyncHandler(async (req, res) => {
  const driveId = String(req.query.driveId || "").trim();
  const summary = await summaryService.getSummary({ driveId });
  res.status(200).json(summary);
});
