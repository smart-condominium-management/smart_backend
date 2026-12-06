import { PrismaClient, Role, UserStatus, Language } from "@prisma/client";
import { AppError } from "../../lib/AppError";
import { ErrorCode } from "@smart-condo/contracts";
import {
  hashPassword,
  verifyPassword,
} from "../../lib/password";
import {
  signAccessToken,
  generateRefreshToken,
  hashRefreshToken,
  refreshTokenExpiry,
} from "../../lib/jwt";
import type {
  RegisterBody,
  LoginBody,
  ChangePasswordBody,
  VerifyResidentBody,
} from "@smart-condo/contracts";
import crypto from "crypto";
import { env } from "../../config/env";

const prisma = new PrismaClient();

// ---------------------------------------------------------------- helpers

function unitLabel(unit: { floorNo: number; unitNo: string; block: { name: string } }): string {
  return `${unit.block.name} - Floor ${unit.floorNo} - Unit ${unit.unitNo}`;
}

async function buildUserResponse(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { condo: true, unit: { include: { block: true } } },
  });
  if (!user) throw new AppError(ErrorCode.NOT_FOUND, 404, "User not found");

  return {
    id: user.id,
    fullName: user.fullName,
    roles: user.roles,
    preferredLanguage: user.preferredLanguage,
    status: user.status,
    mustChangePassword: user.mustChangePassword,
    condo: user.condo
      ? { id: user.condo.id, name: user.condo.name, code: user.condo.code }
      : null,
    unit: user.unit ? { id: user.unit.id, label: unitLabel(user.unit) } : null,
  };
}

// ---------------------------------------------------------------- register

export async function registerUser(body: RegisterBody) {
  // 1. Validate condo code
  const condo = await prisma.condo.findUnique({
    where: { code: body.condoCode },
  });
  if (!condo || condo.deletedAt) {
    throw new AppError(ErrorCode.CONDO_CODE_INVALID, 400, "Invalid condominium code");
  }

  // 2. Validate unit belongs to this condo
  const unit = await prisma.unit.findUnique({ where: { id: body.unitId } });
  if (!unit || unit.condoId !== condo.id) {
    throw new AppError(ErrorCode.UNIT_NOT_FOUND, 400, "Unit not found in this condominium");
  }

  // 3. Check phone and Fayda are not already registered
  const existingPhone = await prisma.user.findFirst({
    where: { phoneNumber: body.phoneNumber, deletedAt: null },
  });
  if (existingPhone) {
    throw new AppError(ErrorCode.PHONE_ALREADY_REGISTERED, 409, "Phone number is already registered");
  }

  // 4. Hash the Fayda ID for uniqueness lookups
  const faydaHash = crypto
    .createHmac("sha256", env.FAYDA_HASH_SECRET)
    .update(body.faydaId)
    .digest("hex");

  const existingFayda = await prisma.user.findFirst({
    where: { faydaIdHash: faydaHash, deletedAt: null },
  });
  if (existingFayda) {
    throw new AppError(ErrorCode.FAYDA_ALREADY_REGISTERED, 409, "Fayda ID is already registered");
  }

  // 5. Encrypt the Fayda ID using AES-256-GCM
  // We store: [12-byte IV] + [16-byte Auth Tag] + [Ciphertext] -> base64
  const encKey = crypto.createHash("sha256").update(env.FAYDA_ENC_KEY).digest(); // Derives a 32-byte key
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", encKey, iv);
  const encryptedData = Buffer.concat([cipher.update(body.faydaId, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  const encryptedBlob = Buffer.concat([iv, authTag, encryptedData]).toString("base64");

  // 6. Create user (PENDING_ACTIVATION per §7.1)
  const passwordHash = await hashPassword(body.password);
  const user = await prisma.user.create({
    data: {
      fullName: body.fullName,
      phoneNumber: body.phoneNumber,
      email: body.email ?? null,
      passwordHash,
      faydaIdHash: faydaHash,
      faydaIdEncrypted: encryptedBlob,
      frontIdUrl: body.frontIdUrl,
      backIdUrl: body.backIdUrl,
      roles: [Role.RESIDENT],
      status: UserStatus.PENDING_ACTIVATION,
      mustChangePassword: false,
      preferredLanguage: Language.AM,
      condoId: condo.id,
      unitId: unit.id,
    },
  });

  return {
    id: user.id,
    status: user.status,
    message: "Registration received. Await committee verification.",
  };
}

// ---------------------------------------------------------------- login

export async function loginUser(
  body: LoginBody,
  clientApp: "flutter-resident" | "react-web"
) {
  // 1. Find user by phone (using findFirst because phoneNumber is not @unique)
  const user = await prisma.user.findFirst({
    where: { phoneNumber: body.phoneNumber, deletedAt: null },
    include: { condo: true, unit: { include: { block: true } } },
  });
  if (!user) {
    throw new AppError(ErrorCode.INVALID_CREDENTIALS, 401, "Invalid phone or password");
  }

  // 2. Verify password
  const ok = await verifyPassword(body.password, user.passwordHash);
  if (!ok) {
    throw new AppError(ErrorCode.INVALID_CREDENTIALS, 401, "Invalid phone or password");
  }

  // 3. Status checks
  if (user.status === UserStatus.SUSPENDED) {
    throw new AppError(ErrorCode.ACCOUNT_SUSPENDED, 403, "Account is suspended");
  }
  if (user.status === UserStatus.PENDING_ACTIVATION) {
    throw new AppError(ErrorCode.ACCOUNT_NOT_VERIFIED, 403, "Account is awaiting verification");
  }

  // 4. Client-app role check (§6)
  const isResident = user.roles.includes(Role.RESIDENT);
  const isAdmin = user.roles.some((r) => r === Role.CONDO_ADMIN || r === Role.SUPER_ADMIN);
  if (clientApp === "flutter-resident" && !isResident) {
    throw new AppError(ErrorCode.ROLE_NOT_ALLOWED, 403, "Residents must use the mobile app");
  }
  if (clientApp === "react-web" && !isAdmin) {
    throw new AppError(ErrorCode.ROLE_NOT_ALLOWED, 403, "Admins must use the web dashboard");
  }

  // 5. Issue tokens
  const accessToken = signAccessToken({
    sub: user.id,
    roles: user.roles as Role[],
    condoId: user.condoId,
    unitId: user.unitId,
  });
  const rawRefresh = generateRefreshToken();
  const tokenHash = hashRefreshToken(rawRefresh);

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash,
      deviceInfo: clientApp,
      expiresAt: refreshTokenExpiry(),
    },
  });

  // 6. Update lastLoginAt
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  return {
    accessToken,
    refreshToken: rawRefresh,
    expiresIn: 900, // 15 min
    mustChangePassword: user.mustChangePassword,
    user: await buildUserResponse(user.id),
  };
}

// ---------------------------------------------------------------- refresh rotation

export async function refreshTokens(rawRefresh: string) {
  const tokenHash = hashRefreshToken(rawRefresh);
  const row = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  // 1. Not found → invalid
  if (!row) {
    throw new AppError(ErrorCode.UNAUTHORIZED, 401, "Invalid refresh token");
  }

  // 2. Reuse of revoked token → revoke ALL of this user's sessions
  if (row.revokedAt) {
    await prisma.refreshToken.updateMany({
      where: { userId: row.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    throw new AppError(ErrorCode.UNAUTHORIZED, 401, "Refresh token reuse detected; all sessions revoked");
  }

  // 3. Expired → invalid
  if (row.expiresAt < new Date()) {
    throw new AppError(ErrorCode.UNAUTHORIZED, 401, "Refresh token expired");
  }

  // 4. User status check
  if (!row.user || row.user.deletedAt || row.user.status === UserStatus.SUSPENDED) {
    throw new AppError(ErrorCode.UNAUTHORIZED, 401, "User is not allowed to refresh");
  }

  // 5. Rotate: revoke old, issue new
  const newRaw = generateRefreshToken();
  const newHash = hashRefreshToken(newRaw);
  await prisma.$transaction([
    prisma.refreshToken.update({
      where: { id: row.id },
      data: { revokedAt: new Date() },
    }),
    prisma.refreshToken.create({
      data: {
        userId: row.userId,
        tokenHash: newHash,
        deviceInfo: row.deviceInfo,
        expiresAt: refreshTokenExpiry(),
      },
    }),
  ]);

  const accessToken = signAccessToken({
    sub: row.user.id,
    roles: row.user.roles as Role[],
    condoId: row.user.condoId,
    unitId: row.user.unitId,
  });

  return {
    accessToken,
    refreshToken: newRaw,
    expiresIn: 900,
    mustChangePassword: row.user.mustChangePassword,
    user: await buildUserResponse(row.userId),
  };
}

// ---------------------------------------------------------------- logout

export async function logoutUser(rawRefresh: string) {
  const tokenHash = hashRefreshToken(rawRefresh);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

// ---------------------------------------------------------------- me

export async function getMe(userId: string) {
  return buildUserResponse(userId);
}

// ---------------------------------------------------------------- change password

export async function changePassword(userId: string, body: ChangePasswordBody) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError(ErrorCode.NOT_FOUND, 404, "User not found");

  const ok = await verifyPassword(body.currentPassword, user.passwordHash);
  if (!ok) {
    throw new AppError(ErrorCode.INVALID_CREDENTIALS, 401, "Current password is incorrect");
  }

  const newHash = await hashPassword(body.newPassword);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: newHash, mustChangePassword: false },
  });
}

// ---------------------------------------------------------------- verify resident

export async function verifyResident(
  adminId: string,
  adminCondoId: string,
  residentId: string,
  body: VerifyResidentBody
) {
  const resident = await prisma.user.findUnique({ where: { id: residentId } });
  if (!resident || resident.deletedAt) {
    throw new AppError(ErrorCode.NOT_FOUND, 404, "Resident not found");
  }

  // Tenant isolation: admin can only verify residents of their own condo
  if (resident.condoId !== adminCondoId) {
    throw new AppError(ErrorCode.NOT_FOUND, 404, "Resident not found"); 
  }

  if (resident.status !== UserStatus.PENDING_ACTIVATION) {
    throw new AppError(ErrorCode.INVALID_STATE, 409, "Resident is not awaiting verification");
  }

  if (body.decision === "VERIFY") {
    await prisma.user.update({
      where: { id: residentId },
      data: {
        status: UserStatus.ACTIVE,
        verifiedAt: new Date(),
        verifiedById: adminId,
      },
    });
  } else {
    await prisma.user.update({
      where: { id: residentId },
      data: { status: UserStatus.SUSPENDED },
    });
    await prisma.auditLog.create({
      data: {
        condoId: adminCondoId,
        actorId: adminId,
        action: "RESIDENT_REJECTED",
        entityType: "User",
        entityId: residentId,
        metadata: { reason: body.reason },
      },
    });
  }

  return buildUserResponse(residentId);
}