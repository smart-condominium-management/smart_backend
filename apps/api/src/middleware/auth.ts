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

export const tenantScope: RequestHandler = (req, _res, next) => {
  if (!req.user) {
    return next(
      new AppError(ErrorCode.UNAUTHORIZED, 401, "tenantScope called before requireAuth")
    );
  }
  if (!req.user.condoId) {
    return next(
      new AppError(
        ErrorCode.FORBIDDEN,
        403,
        "This endpoint requires a condo-scoped user"
      )
    );
  }
  req.scope = { condoId: req.user.condoId };
  next();
};