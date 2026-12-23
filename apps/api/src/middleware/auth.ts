import type { RequestHandler } from "express";
import { Role, ErrorCode } from "@smart-condo/contracts";
import { verifyAccessToken } from "../lib/jwt";
import { AppError } from "../lib/AppError";
import jwt from "jsonwebtoken";

// ---------------------------------------------------------------- requireAuth
export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return next(
      new AppError(ErrorCode.UNAUTHORIZED, 401, "Missing or malformed Authorization header")
    );
  }

  const token = header.slice("Bearer ".length).trim();
  if (!token) {
    return next(new AppError(ErrorCode.UNAUTHORIZED, 401, "Empty bearer token"));
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = {
      id: payload.sub,
      roles: payload.roles,
      condoId: payload.condoId,
      unitId: payload.unitId,
    };
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      return next(new AppError(ErrorCode.TOKEN_EXPIRED, 401, "Access token expired"));
    }
    return next(new AppError(ErrorCode.UNAUTHORIZED, 401, "Invalid access token"));
  }
};

// ---------------------------------------------------------------- requireRoles
export function requireRoles(...allowed: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      return next(
        new AppError(ErrorCode.UNAUTHORIZED, 401, "requireRoles called before requireAuth")
      );
    }
    const has = req.user.roles.some((r) => allowed.includes(r));
    if (!has) {
      return next(
        new AppError(
          ErrorCode.FORBIDDEN,
          403,
          `Requires one of roles: ${allowed.join(", ")}`
        )
      );
    }
    next();
  };
}

// ---------------------------------------------------------------- requireClientApp
export const requireClientApp = (
  expected: "flutter-resident" | "react-web"
): RequestHandler => {
  return (req, _res, next) => {
    const header = req.headers["x-client-app"];
    if (typeof header !== "string" || header !== expected) {
      return next(
        new AppError(
          ErrorCode.ROLE_NOT_ALLOWED,
          403,
          `This endpoint requires X-Client-App: ${expected}`
        )
      );
    }
    next();
  };
};

// ---------------------------------------------------------------- tenantScope
//
// Sets req.scope.condoId. Rules:
//   - Condo Admin / Resident: uses their token's condoId. No query param needed.
//   - SUPER_ADMIN (token condoId is null): reads ?condoId= from query OR condoId
//     from request body. If missing → 400 VALIDATION_ERROR.
//   - Any other role: 403.
//
export const tenantScope: RequestHandler = (req, _res, next) => {
  if (!req.user) {
    return next(
      new AppError(ErrorCode.UNAUTHORIZED, 401, "tenantScope called before requireAuth")
    );
  }

  // Condo-scoped user (RESIDENT / CONDO_ADMIN who has condoId)
  if (req.user.condoId) {
    req.scope = { condoId: req.user.condoId };
    return next();
  }

  // SUPER_ADMIN — use ?condoId= or body.condoId
  const isSuperAdmin = req.user.roles.includes("SUPER_ADMIN");
  if (isSuperAdmin) {
    const fromQuery = req.query.condoId as string | undefined;
    const fromBody =
      req.body && typeof req.body === "object"
        ? (req.body as any).condoId
        : undefined;
    const condoId = fromQuery || fromBody;

    if (!condoId || typeof condoId !== "string") {
      return next(
        new AppError(
          ErrorCode.VALIDATION_ERROR,
          400,
          "Super Admin must provide ?condoId= to scope this request"
        )
      );
    }

    req.scope = { condoId };
    return next();
  }

  return next(
    new AppError(
      ErrorCode.FORBIDDEN,
      403,
      "This endpoint requires a condo-scoped user"
    )
  );
};