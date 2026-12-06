import { ErrorCode } from "@smart-condo/contracts";

export type ErrorDetail = {
  field: string;
  issue: string;
};

/**
 * The one error class used across the API.
 *
 * Throw it anywhere; the global error handler (middleware/error.ts) will
 * convert it into the contract §5.5 shape with the right HTTP status.
 *
 * Examples:
 *   throw new AppError(ErrorCode.INVALID_CREDENTIALS, 401, "Invalid phone or password");
 *   throw new AppError(ErrorCode.VALIDATION_ERROR, 400, "Invalid input", [{ field: "amount", issue: "must be > 0" }]);
 */
export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly statusCode: number;
  public readonly details?: ErrorDetail[];

  constructor(
    code: ErrorCode,
    statusCode: number,
    message: string,
    details?: ErrorDetail[]
  ) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.statusCode = statusCode;
    if (details) this.details = details;
    Error.captureStackTrace?.(this, AppError);
  }
}