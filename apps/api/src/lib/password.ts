import bcrypt from "bcrypt";
import { env } from "../config/env";

/**
 * Hash a plaintext password using bcrypt with the configured salt rounds.
 * Salt rounds come from BCRYPT_SALT_ROUNDS (default 10 per §4 of the contract).
 */
export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, env.BCRYPT_SALT_ROUNDS);
}

/**
 * Compare a plaintext password against a bcrypt hash.
 * Returns true if match, false otherwise. Never throws on mismatch.
 */
export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  // Guard against the seeded SYSTEM user, whose passwordHash is "!" (invalid).
  // bcrypt.compare would throw on a malformed hash; we return false instead.
  if (!hash || hash.length < 20) return false;
  return bcrypt.compare(plain, hash);
}