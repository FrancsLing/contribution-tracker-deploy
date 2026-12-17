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
