import { Router } from "express";
import rateLimit from "express-rate-limit";
import { getPrivateFilePath, uploadSingle } from "../../lib/storage";
import { requireAuth } from "../../middleware/auth";
import { AppError } from "../../lib/AppError";
import { ErrorCode } from "@smart-condo/contracts";
import path from "path";

const router = Router();

// Rate limit the PUBLIC upload — prevent abuse during the registration flow
const publicUploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20,                   // 20 uploads per IP per hour
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: ErrorCode.RATE_LIMITED,
      message: "Too many uploads from this IP. Try again later.",
    },
  },
});

// ---------------------------------------------------------------- PUBLIC upload (for /auth/register)
// No auth required, rate-limited per IP. Used for frontIdUrl / backIdUrl during registration.

router.post("/public-upload", publicUploadLimiter, uploadSingle, (req, res, next) => {
  if (!req.file) {
    return next(new AppError(ErrorCode.VALIDATION_ERROR, 400, "No file uploaded"));
  }
  res.status(201).json({
    url: `/api/v1/files/${req.file.filename}`,
    filename: req.file.filename,
    size: req.file.size,
    mimetype: req.file.mimetype,
  });
});

// ---------------------------------------------------------------- AUTHENTICATED upload
// Logged-in users only (maintenance photos, receipts, etc.)

router.post("/upload", requireAuth, uploadSingle, (req, res, next) => {
  if (!req.file) {
    return next(new AppError(ErrorCode.VALIDATION_ERROR, 400, "No file uploaded"));
  }
  res.status(201).json({
    url: `/api/v1/files/${req.file.filename}`,
    filename: req.file.filename,
    size: req.file.size,
    mimetype: req.file.mimetype,
  });
});

// ---------------------------------------------------------------- serve a file (auth required)

router.get("/:filename", requireAuth, (req, res, next) => {
  const fullPath = getPrivateFilePath(req.params.filename);
  if (!fullPath) {
    return next(new AppError(ErrorCode.NOT_FOUND, 404, "File not found"));
  }

  const ext = path.extname(fullPath).toLowerCase();
  const contentType =
    ext === ".png" ? "image/png" :
    ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" :
    ext === ".pdf" ? "application/pdf" :
    "application/octet-stream";

  res.setHeader("Content-Type", contentType);
  res.setHeader("Content-Disposition", "inline");
  res.setHeader("Cache-Control", "private, max-age=300");
  res.sendFile(fullPath);
});

export default router;