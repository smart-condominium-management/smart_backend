import jwt from "jsonwebtoken";
import crypto from "crypto";
import { env } from "../config/env";
import { Role } from "@smart-condo/contracts";

// ---------------------------------------------------------------- access tokens

export type AccessTokenPayload = {
  sub: string;       // user id
  roles: Role[];
  condoId: string | null;
  unitId: string | null;
};

/**
 * Sign a short-lived access token (default 15m per §7.4).
 */
export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
  } as jwt.SignOptions);
}

/**
 * Verify an access token. Throws jsonwebtoken's TokenExpiredError or
 * JsonWebTokenError on failure; the caller (requireAuth) catches and
 * converts to a proper AppError.
 */
export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET);
  if (typeof decoded === "string") {
    throw new jwt.JsonWebTokenError("Invalid token payload");
  }
  return decoded as AccessTokenPayload;
}

// ---------------------------------------------------------------- refresh tokens

/**
 * Refresh tokens are random opaque strings — NOT JWTs. That's deliberate:
 *  - They're stored hashed in the DB (refresh_tokens.tokenHash), so they
 *    must be revocable server-side. JWTs are stateless and can't be revoked
 *    without a blocklist — which defeats the purpose.
 *  - They're longer-lived (7 days) so they live in httpOnly cookies or
 *    flutter_secure_storage; never in JS-readable memory.
 *  - We generate a random 64-byte base64url string (~86 chars) and return it
 *    to the client. The DB stores only the SHA-256 hash.
 */
export function generateRefreshToken(): string {
  return crypto.randomBytes(64).toString("base64url");
}

/**
 * Hash a refresh token for storage in the DB.
 * SHA-256 is fine here (not bcrypt) because:
 *  - The token is already 64 bytes of entropy (brute-forcing is infeasible).
 *  - Hashing must be fast (every refresh does a lookup).
 *  - It's not a user-chosen password, so no need for slow hashing.
 */
export function hashRefreshToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

/**
 * Compute the expiresAt timestamp for a new refresh token.
 * Returns a Date 7 days from now (from JWT_REFRESH_EXPIRES_IN).
 */
export function refreshTokenExpiry(): Date {
  // env.JWT_REFRESH_EXPIRES_IN is a string like "7d". Parse it.
  const raw = env.JWT_REFRESH_EXPIRES_IN;
  const match = /^(\d+)([smhd])$/.exec(raw);
  if (!match) {
    throw new Error(`Invalid JWT_REFRESH_EXPIRES_IN format: ${raw}`);
  }
  const [, numStr, unit] = match;
  const n = parseInt(numStr, 10);
  const ms =
    unit === "s" ? n * 1000 :
    unit === "m" ? n * 60 * 1000 :
    unit === "h" ? n * 60 * 60 * 1000 :
                  n * 24 * 60 * 60 * 1000;
  return new Date(Date.now() + ms);
}