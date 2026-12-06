import type { RequestHandler } from "express";
import { ZodTypeAny } from "zod";
import { AppError } from "../lib/AppError";
import { ErrorCode } from "@smart-condo/contracts";

type Source = "body" | "query" | "params";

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

    if (source === "body") req.body = result.data;
    else if (source === "query") (req as any).validatedQuery = result.data;
    else if (source === "params") (req as any).validatedParams = result.data;

    next();
  };
}
