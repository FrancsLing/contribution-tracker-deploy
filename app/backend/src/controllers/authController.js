import { extractBearerToken } from "../middlewares/authMiddleware.js";
import * as authService from "../services/authService.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateLoginBody, validateRegisterBody } from "../validators/authValidator.js";

export const register = asyncHandler(async (req, res) => {
  const payload = validateRegisterBody(req.body);
  const result = await authService.register(payload);
  res.status(201).json(result);
});

export const login = asyncHandler(async (req, res) => {
  const payload = validateLoginBody(req.body);
  const result = await authService.login(payload);
  res.status(200).json(result);
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.token || extractBearerToken(req);
  const result = await authService.logout(token);
  res.status(200).json(result);
});
