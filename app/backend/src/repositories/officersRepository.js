import { requestJsonServer } from "./jsonServerClient.js";

export async function listOfficerRequests() {
  const requests = await requestJsonServer("/officerRequests");
  return Array.isArray(requests) ? requests : [];
}

export async function findOfficerRequestById(id) {
  if (!id) return null;
  return requestJsonServer(`/officerRequests/${encodeURIComponent(String(id))}`);
}

export async function createOfficerRequest(requestItem) {
  return requestJsonServer("/officerRequests", {
    method: "POST",
    body: requestItem,
  });
}

export async function updateOfficerRequest(id, patch) {
  return requestJsonServer(`/officerRequests/${encodeURIComponent(String(id))}`, {
    method: "PATCH",
    body: patch,
  });
}
