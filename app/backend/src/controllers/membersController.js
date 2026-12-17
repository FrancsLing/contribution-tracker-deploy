import * as membersService from "../services/membersService.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  validateCreateMemberBody,
  validateMembersQuery,
} from "../validators/membersValidator.js";

export const listMembers = asyncHandler(async (req, res) => {
  const filters = validateMembersQuery(req.query);
  const members = await membersService.listMembers(filters);
  res.status(200).json(members);
});

export const createMember = asyncHandler(async (req, res) => {
  const payload = validateCreateMemberBody(req.body);
  const member = await membersService.createMember(payload);
  res.status(201).json(member);
});

export const deleteMember = asyncHandler(async (req, res) => {
  const result = await membersService.deleteMember(req.params.id);
  res.status(200).json(result);
});
