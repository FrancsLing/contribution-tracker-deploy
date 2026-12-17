import { requestJsonServer } from "./jsonServerClient.js";

export async function getDrive() {
  return requestJsonServer("/collectionDrive");
}

export async function updateDrive(drive) {
  return requestJsonServer("/collectionDrive", {
    method: "PUT",
    body: drive,
  });
}

export async function listDrives() {
  const drives = await requestJsonServer("/collectionDrives");
  return Array.isArray(drives) ? drives : [];
}

export async function findDriveById(id) {
  if (!id) return null;
  return requestJsonServer(`/collectionDrives/${encodeURIComponent(String(id))}`);
}

export async function createDrive(drive) {
  return requestJsonServer("/collectionDrives", {
    method: "POST",
    body: drive,
  });
}

export async function patchDrive(id, patch) {
  return requestJsonServer(`/collectionDrives/${encodeURIComponent(String(id))}`, {
    method: "PATCH",
    body: patch,
  });
}

export async function deleteDrive(id) {
  return requestJsonServer(`/collectionDrives/${encodeURIComponent(String(id))}`, {
    method: "DELETE",
  });
}
