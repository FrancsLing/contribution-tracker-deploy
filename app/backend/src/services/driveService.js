import * as driveRepository from "../repositories/driveRepository.js";
import * as membersRepository from "../repositories/membersRepository.js";
import { computeMemberOverdue, computeMemberStatus } from "./membersService.js";

export async function getCollectionDrive() {
  return driveRepository.getDrive();
}

export async function updateCollectionDrive(updates) {
  const current = (await driveRepository.getDrive()) || {};
  const previousTarget = Number(current.targetAmount || 500);
  const nextTitle = updates.title ?? current.title ?? "BSIT Department Contributions";
  const nextPurpose = updates.purpose ?? current.purpose ?? "Departmental Fund";
  const nextTarget =
    updates.targetAmount !== undefined
      ? Number(updates.targetAmount)
      : previousTarget;
  const nextDeadline = updates.deadline ?? current.deadline ?? "2026-11-30";

  const nextDrive = {
    ...current,
    ...updates,
    title: nextTitle,
    purpose: nextPurpose,
    targetAmount: nextTarget,
    deadline: nextDeadline,
    subtitle:
      updates.subtitle !== undefined
        ? updates.subtitle
        : `${nextPurpose} · Target ₱${nextTarget} · Deadline ${nextDeadline}`,
  };

  const savedDrive = await driveRepository.updateDrive(nextDrive);

  if (updates.targetAmount !== undefined || updates.deadline !== undefined) {
    const members = await membersRepository.listMembers();
    await Promise.all(
      members.map(member => {
        const currentMemberTarget = Number(member.targetAmount || 0);
        const shouldUpdateTarget =
          updates.targetAmount !== undefined &&
          (currentMemberTarget === previousTarget || currentMemberTarget === 0);
        const resolvedTarget = shouldUpdateTarget ? nextTarget : currentMemberTarget;
        const paid = Number(member.paidAmount || 0);
        const nextRemaining = Math.max(0, resolvedTarget - paid);
        const nextStatus = computeMemberStatus(resolvedTarget, paid);
        const nextOverdue = computeMemberOverdue(resolvedTarget, paid, nextDeadline);

        if (
          resolvedTarget !== currentMemberTarget ||
          nextRemaining !== Number(member.remainingAmount ?? -1) ||
          nextStatus !== member.status ||
          nextOverdue !== Boolean(member.overdue)
        ) {
          return membersRepository.updateMember(member.id, {
            targetAmount: resolvedTarget,
            remainingAmount: nextRemaining,
            status: nextStatus,
            overdue: nextOverdue,
          });
        }
        return null;
      })
    );
  }

  return savedDrive;
}
