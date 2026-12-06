import { Router } from "express";
import { getPrivateFilePath } from "../../lib/storage";
import { requireAuth } from "../../middleware/auth";
import { AppError } from "../../lib/AppError";
import { ErrorCode } from "@smart-condo/contracts";
import path from "path";

const router = Router();

// GET /api/v1/files/:filename — requires authentication
router.get("/:filename", requireAuth, (req, res, next) => {
  const fullPath = getPrivateFilePath(req.params.filename);
  if (!fullPath) {
    return next(new AppError(ErrorCode.NOT_FOUND, 404, "File not found"));
  }

  // Determine content type from extension
  const ext = path.extname(fullPath).toLowerCase();
  const contentType =
    ext === ".png" ? "image/png" :
    ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" :
    ext === ".pdf" ? "application/pdf" :
    "application/octet-stream";

  res.setHeader("Content-Type", contentType);
  res.setHeader("Content-Disposition", "inline");
  res.setHeader("Cache-Control", "private, max-age=300"); // 5 min cache
  res.sendFile(fullPath);
});

export default router;