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
