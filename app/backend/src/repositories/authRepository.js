import { requestJsonServer } from "./jsonServerClient.js";

export async function listUsers() {
  const users = await requestJsonServer("/users");
  return Array.isArray(users) ? users : [];
}

export async function findUserById(id) {
  if (!id) return null;
  return requestJsonServer(`/users/${encodeURIComponent(String(id))}`);
}

export async function findUserByEmail(email) {
  const normalized = String(email || "").trim().toLowerCase();
  if (!normalized) return null;
  const users = await listUsers();
  return users.find(user => String(user.email || "").trim().toLowerCase() === normalized) || null;
}

export async function findUserByStudentId(studentId) {
  const normalized = String(studentId || "").trim().toLowerCase();
  if (!normalized) return null;
  const users = await listUsers();
  return (
    users.find(user => String(user.studentId || "").trim().toLowerCase() === normalized) || null
  );
}

export async function findUserByIdentifier(identifier) {
  const normalized = String(identifier || "").trim().toLowerCase();
  if (!normalized) return null;
  const users = await listUsers();
  return (
    users.find(
      user =>
        String(user.email || "").trim().toLowerCase() === normalized ||
        String(user.username || "").trim().toLowerCase() === normalized ||
        String(user.studentId || "").trim().toLowerCase() === normalized
    ) || null
  );
}

export async function createUser(user) {
  return requestJsonServer("/users", { method: "POST", body: user });
}

export async function updateUser(id, patch) {
  return requestJsonServer(`/users/${encodeURIComponent(String(id))}`, {
    method: "PATCH",
    body: patch,
  });
}

export async function listSessions() {
  const sessions = await requestJsonServer("/sessions");
  return Array.isArray(sessions) ? sessions : [];
}

export async function createSession(session) {
  return requestJsonServer("/sessions", { method: "POST", body: session });
}

export async function findSessionByToken(token) {
  if (!token) return null;
  const sessions = await listSessions();
  return sessions.find(session => session.token === token) || null;
}

export async function deleteSessionsByToken(token) {
  if (!token) return;
  const sessions = await listSessions();
  const matching = sessions.filter(session => session.token === token);
  await Promise.all(
    matching.map(session =>
      requestJsonServer(`/sessions/${encodeURIComponent(String(session.id))}`, {
        method: "DELETE",
      })
    )
  );
}
