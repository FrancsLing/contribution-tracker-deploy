import * as contributionsRepository from "../repositories/contributionsRepository.js";
import * as driveRepository from "../repositories/driveRepository.js";
import * as expensesRepository from "../repositories/expensesRepository.js";
import { AppError } from "../utils/AppError.js";
import { generateId } from "../utils/crypto.js";
import { deleteExpense } from "./expensesService.js";

export async function listCollectionDrives() {
  const drives = await driveRepository.listDrives();
  return [...drives].sort((a, b) =>
    String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
  );
}

export async function resolveDrive(driveId) {
  const normalizedId = String(driveId || "").trim();
  if (normalizedId) {
    return (await driveRepository.findDriveById(normalizedId)) || null;
  }

  const active = await driveRepository.getDrive();
  if (active && active.id) {
    const matched = await driveRepository.findDriveById(active.id);
    return matched || active;
  }

  const drives = await listCollectionDrives();
  if (drives.length > 0) {
    return drives[0];
  }

  return active && Object.keys(active).length > 0 ? active : null;
}

export async function getCollectionDrive(driveId) {
  return resolveDrive(driveId);
}

export async function createCollectionDrive(payload) {
  const targetAmount = Number(payload.targetAmount);
  const newDrive = {
    id: generateId("drv"),
    title: payload.title,
    purpose: payload.purpose,
    targetAmount,
    ...(payload.startDate ? { startDate: payload.startDate } : {}),
    deadline: payload.deadline,
    ...(payload.period ? { period: payload.period } : {}),
    status: payload.status || "active",
    subtitle:
      payload.subtitle !== undefined
        ? payload.subtitle
        : `${payload.purpose} · Target ₱${targetAmount} · Deadline ${payload.deadline}`,
    createdAt: new Date().toISOString(),
  };

  const created = await driveRepository.createDrive(newDrive);
  await driveRepository.updateDrive(created);
  return created;
}

export async function updateCollectionDrive(updates, explicitDriveId) {
  const targetDriveId = String(explicitDriveId || updates.driveId || "").trim();
  const { driveId: _ignoredDriveId, ...cleanUpdates } = updates;
  const resolved = await resolveDrive(targetDriveId);

  if (!resolved || !resolved.id) {
    const fallbackTitle = cleanUpdates.title ?? "BSIT Department Contributions";
    const fallbackPurpose = cleanUpdates.purpose ?? "Departmental Fund";
    const fallbackTarget = Number(cleanUpdates.targetAmount ?? 500);
    const fallbackDeadline = cleanUpdates.deadline ?? "2026-11-30";
    return createCollectionDrive({
      ...cleanUpdates,
      title: fallbackTitle,
      purpose: fallbackPurpose,
      targetAmount: fallbackTarget,
      deadline: fallbackDeadline,
    });
  }

  const previousTarget = Number(resolved.targetAmount || 500);
  const nextTitle = cleanUpdates.title ?? resolved.title ?? "BSIT Department Contributions";
  const nextPurpose = cleanUpdates.purpose ?? resolved.purpose ?? "Departmental Fund";
  const nextTarget =
    cleanUpdates.targetAmount !== undefined
      ? Number(cleanUpdates.targetAmount)
      : previousTarget;
  const nextDeadline = cleanUpdates.deadline ?? resolved.deadline ?? "2026-11-30";

  const nextDrive = {
    ...resolved,
    ...cleanUpdates,
    title: nextTitle,
    purpose: nextPurpose,
    targetAmount: nextTarget,
    deadline: nextDeadline,
    subtitle:
      cleanUpdates.subtitle !== undefined
        ? cleanUpdates.subtitle
        : `${nextPurpose} · Target ₱${nextTarget} · Deadline ${nextDeadline}`,
  };

  const savedDrive = await driveRepository.patchDrive(resolved.id, nextDrive);
  const active = await driveRepository.getDrive();
  if (!active?.id || active.id === resolved.id) {
    await driveRepository.updateDrive(savedDrive);
  }

  return savedDrive;
}

export async function deleteCollectionDrive(id) {
  const existing = await driveRepository.findDriveById(id);
  if (!existing) {
    throw new AppError(404, "Collection period not found.", "NOT_FOUND");
  }

  const [contributions, expenses] = await Promise.all([
    contributionsRepository.listContributions(),
    expensesRepository.listExpenses(),
  ]);

  const scopedContributions = contributions.filter(c => c.driveId === id);
  const scopedExpenses = expenses.filter(e => e.driveId === id);

  await Promise.all([
    ...scopedContributions.map(c => contributionsRepository.deleteContribution(c.id)),
    ...scopedExpenses.map(e => deleteExpense(e.id)),
  ]);

  await driveRepository.deleteDrive(id);

  const active = await driveRepository.getDrive();
  if (active?.id === id) {
    const remaining = await listCollectionDrives();
    await driveRepository.updateDrive(remaining[0] || {});
  }

  return { deleted: true, id };
}
