import * as authRepository from "../repositories/authRepository.js";
import * as driveRepository from "../repositories/driveRepository.js";
import * as membersRepository from "../repositories/membersRepository.js";
import { AppError } from "../utils/AppError.js";
import { generateId, generateToken, hashPassword, verifyPassword } from "../utils/crypto.js";
import { computeMemberOverdue } from "./membersService.js";

export function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username || "",
    fullName: user.fullName || "",
    email: user.email || "",
    studentId: user.studentId || "",
    section: user.section || "",
    role: user.role || "student",
    verified: Boolean(user.verified),
  };
}

export async function register({ fullName, email, studentId, section, password }) {
  const existingEmail = await authRepository.findUserByEmail(email);
  if (existingEmail) {
    throw new AppError(409, "An account with this email already exists.", "CONFLICT");
  }

  if (studentId) {
    const existingStudent = await authRepository.findUserByStudentId(studentId);
    if (existingStudent) {
      throw new AppError(409, "An account with this student ID already exists.", "CONFLICT");
    }
  }

  const passwordHash = await hashPassword(password);
  const emailLower = email.toLowerCase();
  const newUser = await authRepository.createUser({
    id: generateId("usr"),
    username: emailLower.split("@")[0],
    fullName,
    email,
    studentId,
    section,
    role: "student",
    verified: true,
    passwordHash,
  });

  const members = await membersRepository.listMembers();
  const existingMember = studentId
    ? members.find(
        m => String(m.studentId || "").trim().toLowerCase() === studentId.toLowerCase()
      )
    : members.find(
        m =>
          String(m.fullName || "").trim().toLowerCase() === fullName.toLowerCase() &&
          String(m.section || "").trim() === section
      );

  if (!existingMember) {
    const drive = await driveRepository.getDrive();
    const targetAmount = Number(drive?.targetAmount || 500);
    await membersRepository.createMember({
      id: generateId("mem"),
      fullName,
      studentId,
      section,
      targetAmount,
      paidAmount: 0,
      remainingAmount: targetAmount,
      status: "Unpaid",
      overdue: computeMemberOverdue(targetAmount, 0, drive?.deadline),
    });
  }

  const token = generateToken();
  await authRepository.createSession({
    id: generateId("ses"),
    token,
    userId: newUser.id,
    createdAt: new Date().toISOString(),
  });

  return {
    token,
    user: sanitizeUser(newUser),
    message: "Account created.",
  };
}

export async function login({ identifier, password }) {
  const user = await authRepository.findUserByIdentifier(identifier);
  if (!user) {
    throw new AppError(401, "Invalid email/username or password.", "UNAUTHORIZED");
  }

  const passwordMatches = await verifyPassword(password, user.passwordHash);
  if (!passwordMatches) {
    throw new AppError(401, "Invalid email/username or password.", "UNAUTHORIZED");
  }

  const token = generateToken();
  await authRepository.createSession({
    id: generateId("ses"),
    token,
    userId: user.id,
    createdAt: new Date().toISOString(),
  });

  return {
    token,
    user: sanitizeUser(user),
  };
}

export async function logout(token) {
  if (token) {
    await authRepository.deleteSessionsByToken(token);
  }
  return { message: "Signed out." };
}

export async function authenticateToken(token) {
  if (!token) return null;
  const session = await authRepository.findSessionByToken(token);
  if (!session || !session.userId) return null;
  const user = await authRepository.findUserById(session.userId);
  return sanitizeUser(user);
}
