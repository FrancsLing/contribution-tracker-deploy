import { unlink } from "node:fs/promises";
import * as expensesService from "../services/expensesService.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  validateCreateExpenseBody,
  validateExpensesQuery,
} from "../validators/expensesValidator.js";

export const listExpenses = asyncHandler(async (req, res) => {
  const filters = validateExpensesQuery(req.query);
  const expenses = await expensesService.listExpenses(filters);
  res.status(200).json(expenses);
});

export const createExpense = asyncHandler(async (req, res) => {
  let payload;
  try {
    payload = validateCreateExpenseBody(req.body);
  } catch (error) {
    if (req.file?.path) {
      await unlink(req.file.path).catch(() => {});
    }
    throw error;
  }

  if (req.file) {
    payload.proofUrl = `/uploads/receipts/${encodeURIComponent(req.file.filename)}`;
    payload.proofType = req.file.mimetype || "application/octet-stream";
    if (!payload.proofLabel) {
      payload.proofLabel = req.file.originalname || req.file.filename;
    }
  }

  const expense = await expensesService.createExpense(payload);
  res.status(201).json(expense);
});

export const deleteExpense = asyncHandler(async (req, res) => {
  const result = await expensesService.deleteExpense(req.params.id);
  res.status(200).json(result);
});
