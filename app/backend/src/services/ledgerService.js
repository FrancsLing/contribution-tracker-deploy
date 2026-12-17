import * as contributionsRepository from "../repositories/contributionsRepository.js";
import * as driveRepository from "../repositories/driveRepository.js";
import * as expensesRepository from "../repositories/expensesRepository.js";
import * as membersRepository from "../repositories/membersRepository.js";
import { generateId } from "../utils/crypto.js";
import { computeMemberOverdue, computeMemberStatus } from "./membersService.js";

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
} = {}) {
  const [contributions, expenses] = await Promise.all([
    contributionsRepository.listContributions(),
    expensesRepository.listExpenses(),
  ]);

  const combined = [
    ...contributions.map(mapContributionToLedgerItem),
    ...expenses.map(mapExpenseToLedgerItem),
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
}) {
  const contribution = await contributionsRepository.createContribution({
    id: generateId("con"),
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

  const members = await membersRepository.listMembers();
  const matchedMember = members.find(
    m =>
      (studentId &&
        String(m.studentId || "").trim().toLowerCase() === studentId.toLowerCase()) ||
      (String(m.fullName || "").trim().toLowerCase() === studentName.toLowerCase() &&
        String(m.section || "").trim() === section)
  );

  if (matchedMember) {
    const drive = await driveRepository.getDrive();
    const nextPaid = Number(matchedMember.paidAmount || 0) + amount;
    const target = Number(matchedMember.targetAmount || 0);
    const nextStatus = computeMemberStatus(target, nextPaid);
    await membersRepository.updateMember(matchedMember.id, {
      paidAmount: nextPaid,
      remainingAmount: Math.max(0, target - nextPaid),
      status: nextStatus,
      overdue: computeMemberOverdue(target, nextPaid, drive?.deadline),
    });
  }

  return contribution;
}
