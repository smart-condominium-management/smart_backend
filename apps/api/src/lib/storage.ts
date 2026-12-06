import multer from "multer";
import path from "path";
import crypto from "crypto";
import fs from "fs";
import { env } from "../config/env";

// Ensure the private upload directory exists
const uploadDir = path.resolve(process.cwd(), env.UPLOAD_DIR);
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

/**
 * Multer storage engine that:
 *  - Generates a random filename (prevents path traversal & guessable names)
 *  - Preserves the original extension (jpg, png, pdf)
 *  - Only accepts images (max 5MB)
 */
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const randomName = crypto.randomBytes(16).toString("hex");
    cb(null, `${randomName}${ext}`);
  },
});

export const uploadSingle = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/jpg", "application/pdf"];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`File type ${file.mimetype} is not allowed`));
    }
  },
}).single("file"); // 'file' is the form-data field name

/**
 * Convert a stored filename to a relative URL like "/api/v1/files/<name>".
 * The route serving this URL must be authenticated and check ownership.
 */
export function fileUrl(filename: string): string {
  return `${env.PUBLIC_UPLOAD_BASE}/${filename}`;
}

/**
 * Serve a private file IF and ONLY IF the requester has access.
 * For the prototype: authenticated users only. In production, add
 * ownership checks (e.g., a resident can only see their own ID photo).
 */
export function getPrivateFilePath(filename: string): string | null {
  // Prevent path traversal — refuse anything with slashes
  if (filename.includes("/") || filename.includes("\\") || filename.includes("..")) {
    return null;
  }
  const fullPath = path.join(uploadDir, filename);
  if (!fs.existsSync(fullPath)) return null;
  return fullPath;
}