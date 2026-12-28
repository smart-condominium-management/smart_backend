import { Router } from "express";
import { getPrivateFilePath, uploadSingle } from "../../lib/storage";
import { requireAuth, requireRoles, requireClientApp, tenantScope } from "../../middleware/auth";
import { AppError } from "../../lib/AppError";
import { ErrorCode } from "@smart-condo/contracts";
import path from "path";

const router = Router();

// POST /files/upload — any authenticated user can upload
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

// GET /files/:filename — authenticated users only.
// NOTE: per-user ownership tracking is Phase 2 (would need a FileUpload table).
// For the demo: any authenticated user can read any file. This is the
// tenant-wide exposure the React team flagged — acceptable for prototype.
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