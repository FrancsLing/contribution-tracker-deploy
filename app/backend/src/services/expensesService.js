import { unlink } from "node:fs/promises";
import path from "node:path";
import { config } from "../config/env.js";
import * as expensesRepository from "../repositories/expensesRepository.js";
import { AppError } from "../utils/AppError.js";
import { generateId } from "../utils/crypto.js";
import { resolveDrive } from "./driveService.js";

function matchesDrive(record, resolvedDriveId) {
  const recDriveId = String(record?.driveId || "").trim();
  const targetId = String(resolvedDriveId || "").trim();
  return targetId ? recDriveId === targetId : !recDriveId;
}

export async function listExpenses({
  search = "",
  purpose = "",
  section = "",
  dateFrom = "",
  dateTo = "",
  driveId = "",
} = {}) {
  const [drive, expenses] = await Promise.all([
    resolveDrive(driveId),
    expensesRepository.listExpenses(),
  ]);
  const resolvedDriveId = drive?.id || "";
  const normalizedSearch = search.toLowerCase();

  return expenses.filter(item => {
    if (!matchesDrive(item, resolvedDriveId)) return false;
    if (normalizedSearch) {
      const text = `${item.title || ""} ${item.purpose || ""} ${item.proofLabel || ""}`.toLowerCase();
      if (!text.includes(normalizedSearch)) return false;
    }
    if (purpose && purpose !== "all" && item.purpose !== purpose) return false;
    if (section && section !== "all" && item.section !== section) return false;
    const itemDate = String(item.date || "").slice(0, 10);
    if (dateFrom && (!itemDate || itemDate < dateFrom)) return false;
    if (dateTo && (!itemDate || itemDate > dateTo)) return false;
    return true;
  });
}

export async function createExpense({
  title,
  purpose,
  section,
  amount,
  date,
  proofLabel,
  proofUrl,
  proofType,
  driveId = "",
}) {
  const drive = await resolveDrive(driveId);
  const resolvedDriveId = drive?.id || "";

  return expensesRepository.createExpense({
    id: generateId("exp"),
    driveId: resolvedDriveId,
    title,
    purpose,
    section,
    date,
    amount,
    proofUrl,
    proofType,
    proofLabel,
  });
}

export async function deleteExpense(id) {
  const existing = await expensesRepository.findExpenseById(id);
  if (!existing) {
    throw new AppError(404, "Expense not found.", "NOT_FOUND");
  }

  await expensesRepository.deleteExpense(id);

  if (typeof existing.proofUrl === "string" && existing.proofUrl.startsWith("/uploads/receipts/")) {
    const filename = path.basename(
      decodeURIComponent(existing.proofUrl.slice("/uploads/receipts/".length))
    );
    if (filename) {
      const filePath = path.resolve(config.RECEIPTS_DIR, filename);
      if (filePath.startsWith(path.resolve(config.RECEIPTS_DIR))) {
        await unlink(filePath).catch(() => {});
      }
    }
  }

  return { deleted: true, id };
}
