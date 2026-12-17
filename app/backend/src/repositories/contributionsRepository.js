import { requestJsonServer } from "./jsonServerClient.js";

export async function listContributions() {
  const contributions = await requestJsonServer("/contributions");
  return Array.isArray(contributions) ? contributions : [];
}

export async function createContribution(contribution) {
  return requestJsonServer("/contributions", {
    method: "POST",
    body: contribution,
  });
}

export async function findContributionById(id) {
  if (!id) return null;
  return requestJsonServer(`/contributions/${encodeURIComponent(String(id))}`);
}

export async function deleteContribution(id) {
  return requestJsonServer(`/contributions/${encodeURIComponent(String(id))}`, {
    method: "DELETE",
  });
}
