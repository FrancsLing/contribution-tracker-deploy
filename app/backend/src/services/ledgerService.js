import * as contributionsRepository from "../repositories/contributionsRepository.js";
import * as expensesRepository from "../repositories/expensesRepository.js";
import { AppError } from "../utils/AppError.js";
import { generateId } from "../utils/crypto.js";
import { resolveDrive } from "./driveService.js";

function matchesDrive(record, resolvedDriveId) {
  const recDriveId = String(record?.driveId || "").trim();
  const targetId = String(resolvedDriveId || "").trim();
  return targetId ? recDriveId === targetId : !recDriveId;
}

function mapContributionToLedgerItem(item) {
  return {
    id: item.id,
    title: item.title,
    type: "Contribution",
    section: item.section,
    purpose: item.purpose,
    date: item.date,
    amount: Number(item.amount || 0),
    proofUrl: item.proofUrl || "",
    proofLabel: item.proofLabel || "",
  };
}

function mapExpenseToLedgerItem(item) {
  return {
    id: item.id,
    title: item.title,
    type: "Expense",
    section: item.section,
    purpose: item.purpose,
    date: item.date,
    amount: Number(item.amount || 0),
    proofUrl: item.proofUrl || "",
    proofLabel: item.proofLabel || "",
  };
}

export async function listLedger({
  search = "",
  type = "",
  section = "",
  dateFrom = "",
  dateTo = "",
  driveId = "",
} = {}) {
  const [drive, contributions, expenses] = await Promise.all([
    resolveDrive(driveId),
    contributionsRepository.listContributions(),
    expensesRepository.listExpenses(),
  ]);
  const resolvedDriveId = drive?.id || "";

  const combined = [
    ...contributions.filter(item => matchesDrive(item, resolvedDriveId)).map(mapContributionToLedgerItem),
    ...expenses.filter(item => matchesDrive(item, resolvedDriveId)).map(mapExpenseToLedgerItem),
  ].sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));

  const normalizedSearch = search.toLowerCase();

  return combined.filter(item => {
    if (normalizedSearch) {
      const text =
        `${item.title || ""} ${item.purpose || ""} ${item.section || ""} ${item.proofLabel || ""}`.toLowerCase();
      if (!text.includes(normalizedSearch)) return false;
    }
    if (type && type !== "all" && item.type !== type) return false;
    if (section && section !== "all" && item.section !== section) return false;
    const itemDate = String(item.date || "").slice(0, 10);
    if (dateFrom && (!itemDate || itemDate < dateFrom)) return false;
    if (dateTo && (!itemDate || itemDate > dateTo)) return false;
    return true;
  });
}

export async function recordContribution({
  studentName,
  studentId,
  section,
  purpose,
  amount,
  date,
  proofLabel,
  driveId = "",
}) {
  const drive = await resolveDrive(driveId);
  const resolvedDriveId = drive?.id || "";

  const contribution = await contributionsRepository.createContribution({
    id: generateId("con"),
    driveId: resolvedDriveId,
    title: `${studentName} — ${purpose}`,
    type: "Contribution",
    studentName,
    studentId,
    section,
    purpose,
    date,
    amount,
    proofUrl: "",
    proofLabel,
  });

  return contribution;
}

export async function deleteContribution(id) {
  const existing = await contributionsRepository.findContributionById(id);
  if (!existing) {
    throw new AppError(404, "Contribution not found.", "NOT_FOUND");
  }

  await contributionsRepository.deleteContribution(id);

  return { deleted: true, id };
}
