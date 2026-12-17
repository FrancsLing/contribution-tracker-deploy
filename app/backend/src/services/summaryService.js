import * as membersRepository from "../repositories/membersRepository.js";
import * as contributionsRepository from "../repositories/contributionsRepository.js";
import * as expensesRepository from "../repositories/expensesRepository.js";
import { resolveDrive } from "./driveService.js";
import { computeMemberOverdue, computeMemberPaidForPeriod } from "./membersService.js";

const DEFAULT_PURPOSES = ["Departmental shirt", "Event contribution", "Membership dues"];

function matchesDrive(record, resolvedDriveId) {
  const recDriveId = String(record?.driveId || "").trim();
  const targetId = String(resolvedDriveId || "").trim();
  return targetId ? recDriveId === targetId : !recDriveId;
}

export async function getSummary({ driveId = "" } = {}) {
  const [drive, allMembers, allContributions, allExpenses] = await Promise.all([
    resolveDrive(driveId),
    membersRepository.listMembers(),
    contributionsRepository.listContributions(),
    expensesRepository.listExpenses(),
  ]);
  const resolvedDriveId = drive?.id || "";
  const members = allMembers;
  const contributions = allContributions.filter(item => matchesDrive(item, resolvedDriveId));
  const expenses = allExpenses.filter(item => matchesDrive(item, resolvedDriveId));

  const sectionMap = new Map();
  let paidCount = 0;
  let partialCount = 0;
  let unpaidCount = 0;
  let totalUnpaid = 0;

  for (const member of members) {
    const target = Number(drive?.targetAmount || member.targetAmount || 500);
    const paid = computeMemberPaidForPeriod(member, contributions);
    const unpaid = Math.max(0, target - paid);
    const isPaid = target > 0 && paid >= target;
    const isOverdue = computeMemberOverdue(target, paid, drive?.deadline);

    totalUnpaid += unpaid;

    if (isPaid) {
      paidCount += 1;
    } else if (paid > 0) {
      partialCount += 1;
    } else {
      unpaidCount += 1;
    }

    const secName = member.section || "Unassigned";
    if (!sectionMap.has(secName)) {
      sectionMap.set(secName, {
        section: secName,
        target: 0,
        collected: 0,
        unpaid: 0,
        paidCount: 0,
        totalCount: 0,
        overdue: false,
      });
    }

    const sec = sectionMap.get(secName);
    sec.target += target;
    sec.collected += paid;
    sec.unpaid += unpaid;
    sec.totalCount += 1;
    if (isPaid) sec.paidCount += 1;
    if (isOverdue) sec.overdue = true;
  }

  const sections = Array.from(sectionMap.values()).sort((a, b) =>
    a.section.localeCompare(b.section, undefined, { numeric: true })
  );

  const totalCollected = contributions.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const totalExpenses = expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const remainingBalance = totalCollected - totalExpenses;
  const totalStudents = members.length;
  const studentsPaid = paidCount;
  const participationRate =
    totalStudents > 0 ? Math.round((studentsPaid / totalStudents) * 100) : 0;
  const proofCount = expenses.filter(item => item.proofUrl || item.proofLabel).length;

  const purposeMap = new Map();
  for (const defaultPurpose of DEFAULT_PURPOSES) {
    purposeMap.set(defaultPurpose, { purpose: defaultPurpose, collected: 0, spent: 0 });
  }
  for (const item of contributions) {
    const key = item.purpose || "General";
    if (!purposeMap.has(key)) {
      purposeMap.set(key, { purpose: key, collected: 0, spent: 0 });
    }
    purposeMap.get(key).collected += Number(item.amount || 0);
  }
  for (const item of expenses) {
    const key = item.purpose || "General";
    if (!purposeMap.has(key)) {
      purposeMap.set(key, { purpose: key, collected: 0, spent: 0 });
    }
    purposeMap.get(key).spent += Number(item.amount || 0);
  }

  const purposes = Array.from(purposeMap.values()).map(entry => ({
    purpose: entry.purpose,
    collected: entry.collected,
    spent: entry.spent,
    remaining: Math.max(0, entry.collected - entry.spent),
    utilization: entry.collected > 0 ? Math.round((entry.spent / entry.collected) * 100) : 0,
  }));

  return {
    drive: drive || null,
    totals: {
      totalCollected,
      totalUnpaid,
      totalExpenses,
      remainingBalance,
      studentsPaid,
      totalStudents,
      participationRate,
      paidCount,
      partialCount,
      unpaidCount,
      proofCount,
    },
    sections,
    purposes,
  };
}
