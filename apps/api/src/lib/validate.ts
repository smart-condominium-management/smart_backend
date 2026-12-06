import type { RequestHandler } from "express";
import { ZodTypeAny, ZodError } from "zod";
import { AppError } from "../lib/AppError";
import { ErrorCode } from "@smart-condo/contracts";

type Source = "body" | "query" | "params";

/**
 * Validates and *replaces* req[source] with the parsed (and type-coerced) result.
 *
 * Usage:
 *   router.post("/login", validate(LoginBodySchema), loginController);
 *
 * On failure, throws AppError(VALIDATION_ERROR) → handled by errorHandler →
 * returns 400 with { error: { code, message, details: [{ field, issue }] } }.
 *
 * Why we replace req.body: Zod may transform (coerce numbers, trim strings,
 * apply defaults). Controllers should always read the *parsed* value, not the
 * raw input, or they'll miss the transformations.
 */
export function validate<T extends ZodTypeAny>(schema: T, source: Source = "body"): RequestHandler {
  return (req, _res, next) => {
    const raw = req[source];
    const result = schema.safeParse(raw);

    if (!result.success) {
      const details = result.error.errors.map((e) => ({
        field: e.path.join(".") || "(root)",
        issue: e.message,
      }));
      return next(
        new AppError(
          ErrorCode.VALIDATION_ERROR,
          400,
          "Request validation failed",
          details
        )
      );
    }

    // Replace with parsed value
    if (source === "body") req.body = result.data;
    // query/params are read-only in Express — we can't reassign them safely,
    // so we attach the parsed value to a well-known property instead.
    else if (source === "query") (req as any).validatedQuery = result.data;
    else if (source === "params") (req as any).validatedParams = result.data;

    next();
  };
}