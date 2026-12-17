import * as contributionsRepository from "../repositories/contributionsRepository.js";
import * as membersRepository from "../repositories/membersRepository.js";
import { AppError } from "../utils/AppError.js";
import { generateId } from "../utils/crypto.js";
import { resolveDrive } from "./driveService.js";

function matchesDrive(record, resolvedDriveId) {
  const recDriveId = String(record?.driveId || "").trim();
  const targetId = String(resolvedDriveId || "").trim();
  return targetId ? recDriveId === targetId : !recDriveId;
}

export function computeMemberPaidForPeriod(member, periodContributions = []) {
  const memberId = String(member?.studentId || "").trim().toLowerCase();
  const memberName = String(member?.fullName || "").trim().toLowerCase();
  const memberSection = String(member?.section || "").trim();

  return (periodContributions || []).reduce((sum, contrib) => {
    const contribId = String(contrib?.studentId || "").trim().toLowerCase();
    if (memberId && contribId) {
      return contribId === memberId ? sum + Number(contrib?.amount || 0) : sum;
    }
    const contribName = String(contrib?.studentName || "").trim().toLowerCase();
    const contribSection = String(contrib?.section || "").trim();
    if (memberName && contribName === memberName && contribSection === memberSection) {
      return sum + Number(contrib?.amount || 0);
    }
    return sum;
  }, 0);
}

export function computeMemberStatus(targetAmount, paidAmount) {
  if (targetAmount > 0 && paidAmount >= targetAmount) return "Paid";
  if (paidAmount > 0) return "Partial";
  return "Unpaid";
}

export function isDeadlinePassed(deadline, todayIso = new Date().toISOString().slice(0, 10)) {
  const deadlineDate = String(deadline || "").trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deadlineDate)) return false;
  return todayIso > deadlineDate;
}

export function computeMemberOverdue(
  targetAmount,
  paidAmount,
  deadline,
  todayIso = new Date().toISOString().slice(0, 10)
) {
  const target = Number(targetAmount || 0);
  const paid = Number(paidAmount || 0);
  return target > 0 && paid < target && isDeadlinePassed(deadline, todayIso);
}

export async function listMembers({
  search = "",
  section = "",
  status = "",
  sort = "",
  driveId = "",
} = {}) {
  const [drive, members, allContributions] = await Promise.all([
    resolveDrive(driveId),
    membersRepository.listMembers(),
    contributionsRepository.listContributions(),
  ]);
  const deadline = drive?.deadline;
  const resolvedDriveId = drive?.id || "";
  const periodContributions = allContributions.filter(c => matchesDrive(c, resolvedDriveId));
  const normalizedSearch = search.toLowerCase();

  let items = members
    .map(member => {
      const target = Number(drive?.targetAmount || member.targetAmount || 500);
      const paid = computeMemberPaidForPeriod(member, periodContributions);
      return {
        ...member,
        targetAmount: target,
        paidAmount: paid,
        remainingAmount: Math.max(0, target - paid),
        status: computeMemberStatus(target, paid),
        overdue: computeMemberOverdue(target, paid, deadline),
      };
    })
    .filter(member => {
      if (normalizedSearch) {
        const text = `${member.fullName || ""} ${member.studentId || ""}`.toLowerCase();
        if (!text.includes(normalizedSearch)) return false;
      }
      if (section && section !== "all" && member.section !== section) return false;

      const paid = member.paidAmount;
      const target = member.targetAmount;
      if (status && status !== "all") {
        if (status === "Paid" && !(paid >= target && target > 0)) return false;
        if (status === "Unpaid" && paid !== 0) return false;
        if (status === "Partial" && !(paid > 0 && paid < target)) return false;
        if (status === "Late / Missing" && !(member.overdue || paid < target)) return false;
      }
      return true;
    });

  if (sort) {
    items = [...items].sort((a, b) => {
      if (sort === "amount") return Number(b.paidAmount || 0) - Number(a.paidAmount || 0);
      if (sort === "section-asc") {
        return (
          String(a.section || "").localeCompare(String(b.section || ""), undefined, {
            numeric: true,
          }) || String(a.fullName || "").localeCompare(String(b.fullName || ""))
        );
      }
      if (sort === "section-desc") {
        return (
          String(b.section || "").localeCompare(String(a.section || ""), undefined, {
            numeric: true,
          }) || String(a.fullName || "").localeCompare(String(b.fullName || ""))
        );
      }
      return String(a.fullName || "").localeCompare(String(b.fullName || ""));
    });
  }

  return items;
}

export async function createMember({
  fullName,
  studentId,
  section,
  targetAmount,
  paidAmount,
  driveId = "",
}) {
  const [drive, members] = await Promise.all([
    resolveDrive(driveId),
    membersRepository.listMembers(),
  ]);
  const resolvedDriveId = drive?.id || "";
  const duplicate = members.find(
    m => String(m.studentId || "").trim().toLowerCase() === studentId.toLowerCase()
  );
  if (duplicate) {
    throw new AppError(
      409,
      "A member with this student ID already exists.",
      "CONFLICT"
    );
  }

  const resolvedTarget =
    targetAmount !== undefined
      ? targetAmount
      : Number(drive?.targetAmount || 500);

  const member = await membersRepository.createMember({
    id: generateId("mem"),
    fullName,
    studentId,
    section,
    targetAmount: resolvedTarget,
    paidAmount,
    remainingAmount: Math.max(0, resolvedTarget - paidAmount),
    status: computeMemberStatus(resolvedTarget, paidAmount),
    overdue: computeMemberOverdue(resolvedTarget, paidAmount, drive?.deadline),
  });

  if (paidAmount > 0) {
    await contributionsRepository.createContribution({
      id: generateId("con"),
      driveId: resolvedDriveId,
      title: `${fullName} — Initial remittance`,
      type: "Contribution",
      studentName: fullName,
      studentId,
      section,
      purpose: "Membership dues",
      date: new Date().toISOString().slice(0, 10),
      amount: paidAmount,
      proofUrl: "",
      proofLabel: "",
    });
  }

  return member;
}

export async function deleteMember(id) {
  const existing = await membersRepository.findMemberById(id);
  if (!existing) {
    throw new AppError(404, "Member not found.", "NOT_FOUND");
  }
  await membersRepository.deleteMember(id);
  return { deleted: true, id };
}
