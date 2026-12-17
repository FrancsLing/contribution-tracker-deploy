import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { config } from "../config/env.js";
import { hashPasswordSync } from "./crypto.js";
import { createEmptyDbData } from "./seedData.js";

async function writeDatabaseFile(targetPath, data) {
  await mkdir(path.dirname(targetPath), { recursive: true });
  await writeFile(targetPath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

async function readOrInitDatabaseFile(targetPath) {
  const defaults = createEmptyDbData();
  try {
    const raw = await readFile(targetPath, "utf8");
    const trimmed = raw.trim();
    if (!trimmed) {
      return defaults;
    }
    const parsed = JSON.parse(trimmed);
    return {
      ...defaults,
      ...parsed,
      collectionDrive: parsed.collectionDrive ?? defaults.collectionDrive,
      collectionDrives: Array.isArray(parsed.collectionDrives) ? parsed.collectionDrives : [],
      members: Array.isArray(parsed.members) ? parsed.members : [],
      contributions: Array.isArray(parsed.contributions) ? parsed.contributions : [],
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      officerRequests: Array.isArray(parsed.officerRequests) ? parsed.officerRequests : [],
      users: Array.isArray(parsed.users) ? parsed.users : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    };
  } catch (error) {
    if (error?.code === "ENOENT") {
      return defaults;
    }
    throw error;
  }
}

export async function resetDb(targetPath = config.DB_FILE_PATH) {
  const data = createEmptyDbData();
  await writeDatabaseFile(targetPath, data);
  return { targetPath, data };
}

export async function createAdminUser(
  { username, email, password, fullName, section } = {},
  targetPath = config.DB_FILE_PATH
) {
  const resolvedUsername = String(
    username ?? process.env.ADMIN_USERNAME ?? "admin"
  ).trim();
  const resolvedEmail = String(
    email ?? process.env.ADMIN_EMAIL ?? "admin@psits.local"
  ).trim();
  const resolvedPassword = String(
    password ?? process.env.ADMIN_PASSWORD ?? "Admin1234"
  );
  const resolvedFullName = String(
    fullName ?? process.env.ADMIN_NAME ?? "PSITS Administrator"
  ).trim();
  const resolvedSection = String(
    section ?? process.env.ADMIN_SECTION ?? "Department"
  ).trim();

  if (!resolvedUsername || !resolvedEmail || !resolvedPassword) {
    throw new Error("Admin username, email, and password must not be empty.");
  }

  const data = await readOrInitDatabaseFile(targetPath);
  const usernameLower = resolvedUsername.toLowerCase();
  const emailLower = resolvedEmail.toLowerCase();

  const existingIndex = data.users.findIndex(
    u =>
      String(u.username || "").trim().toLowerCase() === usernameLower ||
      String(u.email || "").trim().toLowerCase() === emailLower
  );
  const existing = existingIndex >= 0 ? data.users[existingIndex] : null;

  const adminRecord = {
    id: existing?.id || "usr-admin-1",
    username: resolvedUsername,
    email: resolvedEmail,
    passwordHash: hashPasswordSync(resolvedPassword),
    fullName: resolvedFullName,
    studentId: "",
    section: resolvedSection,
    role: "admin",
    verified: true,
  };

  if (existingIndex >= 0) {
    data.users[existingIndex] = adminRecord;
  } else {
    data.users.push(adminRecord);
  }

  await writeDatabaseFile(targetPath, data);
  return { targetPath, user: adminRecord, updated: existingIndex >= 0 };
}

async function runCli() {
  const command = process.argv[2];
  if (command === "reset") {
    const { targetPath } = await resetDb();
    console.log(`Reset database at ${targetPath}`);
    return;
  }
  if (command === "create-admin") {
    const { targetPath, user, updated } = await createAdminUser();
    console.log(
      `${updated ? "Updated" : "Created"} admin user "${user.username}" (${user.email}) at ${targetPath}`
    );
    return;
  }
  console.error("Usage: node src/utils/dbCli.js <reset|create-admin>");
  process.exitCode = 1;
}

const isMainModule =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMainModule) {
  runCli().catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
}
