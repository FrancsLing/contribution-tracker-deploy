import { requestJsonServer } from "./jsonServerClient.js";

export async function listMembers() {
  const members = await requestJsonServer("/members");
  return Array.isArray(members) ? members : [];
}

export async function createMember(member) {
  return requestJsonServer("/members", {
    method: "POST",
    body: member,
  });
}

export async function updateMember(id, patch) {
  return requestJsonServer(`/members/${encodeURIComponent(String(id))}`, {
    method: "PATCH",
    body: patch,
  });
}

export async function findMemberById(id) {
  if (!id) return null;
  return requestJsonServer(`/members/${encodeURIComponent(String(id))}`);
}

export async function deleteMember(id) {
  return requestJsonServer(`/members/${encodeURIComponent(String(id))}`, {
    method: "DELETE",
  });
}
