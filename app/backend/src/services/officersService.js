import * as authRepository from "../repositories/authRepository.js";
import * as officersRepository from "../repositories/officersRepository.js";
import { AppError } from "../utils/AppError.js";
import { generateId } from "../utils/crypto.js";

export async function listRequests() {
  return officersRepository.listOfficerRequests();
}

export async function decideRequest(id, status) {
  const existing = await officersRepository.findOfficerRequestById(id);
  if (!existing) {
    throw new AppError(404, "Officer request not found.", "NOT_FOUND");
  }

  const updated = await officersRepository.updateOfficerRequest(id, { status });

  if (status === "approved" && existing.email) {
    const matchingUser = await authRepository.findUserByEmail(existing.email);
    if (matchingUser) {
      await authRepository.updateUser(matchingUser.id, {
        role: "officer",
        verified: true,
      });
    }
  }

  return updated;
}

export async function verifyOfficer({ email, verificationCode, role, fullName, section }) {
  const requests = await officersRepository.listOfficerRequests();
  const existing = requests.find(
    item => String(item.email || "").trim().toLowerCase() === email.toLowerCase()
  );

  if (existing) {
    return officersRepository.updateOfficerRequest(existing.id, {
      fullName: fullName || existing.fullName || email.split("@")[0],
      email,
      role,
      section,
      verificationCode,
      status: "pending",
    });
  }

  return officersRepository.createOfficerRequest({
    id: generateId("req"),
    fullName: fullName || email.split("@")[0],
    email,
    role,
    section,
    verificationCode,
    status: "pending",
  });
}
