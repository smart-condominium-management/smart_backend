import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { AppError } from "../lib/AppError";
import { ErrorCode } from "@smart-condo/contracts";

/**
 * 404 handler for unmatched routes. Mounted in app.ts AFTER all real routes.
 * Returns the same §5.5 shape so clients never see an HTML 404.
 */
export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({
    error: {
      code: ErrorCode.NOT_FOUND,
      message: `Route not found: ${req.method} ${req.originalUrl}`,
    },
  });
};

/**
 * Global error handler. Express 4 only recognizes this as an error handler
 * because it has FOUR parameters (err, req, res, next).
 *
 * Order of checks matters:
 *   1. AppError   → use its code/status/details
 *   2. ZodError   → convert to VALIDATION_ERROR with per-field details
 *   3. Anything   → log full stack, return generic INTERNAL_ERROR
 */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  // 1. Our own typed error
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
    return;
  }

  // 2. Zod validation error (should rarely reach here — validate() middleware
  //    usually converts these before controllers run — but if a service
  //    throws a ZodError, handle it consistently)
  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: ErrorCode.VALIDATION_ERROR,
        message: "Request validation failed",
        details: err.errors.map((e) => ({
          field: e.path.join(".") || "(root)",
          issue: e.message,
        })),
      },
    });
    return;
  }

  // 3. Unknown error — never leak the stack to the client
  // (log it in dev; in production, log to pino/Sentry)
  if (process.env.NODE_ENV !== "test") {
    console.error("[UNHANDLED ERROR]", err);
  }
  res.status(500).json({
    error: {
      code: ErrorCode.INTERNAL_ERROR,
      message: "An unexpected error occurred",
    },
  });
};