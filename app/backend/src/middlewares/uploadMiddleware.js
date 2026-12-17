import { randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import multer from "multer";
import { config } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

const ALLOWED_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".gif",
  ".svg",
  ".pdf",
]);

function resolveExtension(file) {
  const rawExt = path.extname(file.originalname || "").toLowerCase();
  if (ALLOWED_EXTENSIONS.has(rawExt)) {
    return rawExt;
  }
  if (file.mimetype === "application/pdf") return ".pdf";
  if (file.mimetype === "image/png") return ".png";
  if (file.mimetype === "image/jpeg") return ".jpg";
  if (file.mimetype === "image/webp") return ".webp";
  if (file.mimetype === "image/gif") return ".gif";
  if (file.mimetype === "image/svg+xml") return ".svg";
  return ".bin";
}

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    const targetDir = config.RECEIPTS_DIR;
    mkdirSync(targetDir, { recursive: true });
    cb(null, targetDir);
  },
  filename(_req, file, cb) {
    const ext = resolveExtension(file);
    cb(null, `receipt-${Date.now()}-${randomBytes(4).toString("hex")}${ext}`);
  },
});

function fileFilter(_req, file, cb) {
  const mime = String(file.mimetype || "").toLowerCase();
  const isAllowed = mime.startsWith("image/") || mime === "application/pdf";
  if (!isAllowed) {
    return cb(new AppError(400, "Receipt attachment must be an image or PDF.", "VALIDATION_ERROR"));
  }
  return cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

export const uploadSingleProof = upload.single("proofFile");
