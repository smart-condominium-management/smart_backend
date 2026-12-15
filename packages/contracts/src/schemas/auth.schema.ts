import { z } from "zod";
import { Role, UserStatus, Language } from "../enums";

// ---------------------------------------------------------------- primitives

export const PhoneSchema = z
  .string()
  .regex(
    /^(\+251[97]\d{8}|0[97]\d{8})$/,
    "Phone must be +2519XXXXXXXX, +2517XXXXXXXX, 09XXXXXXXX, or 07XXXXXXXX"
  )
  .transform((val) => (val.startsWith("0") ? `+251${val.slice(1)}` : val));

export const PasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be at most 72 characters (bcrypt limit)");

export const CondoCodeSchema = z
  .string()
  .min(4)
  .max(50);

// ---------------------------------------------------------------- request bodies

export const RegisterBodySchema = z.object({
  condoCode: CondoCodeSchema,
  fullName: z.string().min(2).max(120),
  phoneNumber: PhoneSchema,
  password: PasswordSchema,
  faydaId: z.string().length(12, "Fayda ID must be exactly 12 digits").regex(/^\d{12}$/),
  email: z.string().email().nullable().optional(),
  unitId: z.string().uuid("unitId must be a UUID"),
  frontIdUrl: z.string().min(1, "frontIdUrl is required"),
  backIdUrl: z.string().min(1, "backIdUrl is required"),
});
export type RegisterBody = z.infer<typeof RegisterBodySchema>;

export const LoginBodySchema = z.object({
  phoneNumber: PhoneSchema,
  password: z.string().min(1, "Password is required"),
});
export type LoginBody = z.infer<typeof LoginBodySchema>;

export const RefreshBodySchema = z.object({
  refreshToken: z.string().min(1),
});
export type RefreshBody = z.infer<typeof RefreshBodySchema>;

export const LogoutBodySchema = RefreshBodySchema;

export const ChangePasswordBodySchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: PasswordSchema,
});
export type ChangePasswordBody = z.infer<typeof ChangePasswordBodySchema>;

export const VerifyResidentBodySchema = z
  .object({
    decision: z.enum(["VERIFY", "REJECT"]),
    reason: z.string().min(1).max(500).optional(),
  })
  .refine(
    (v) => v.decision !== "REJECT" || (v.reason && v.reason.length > 0),
    { message: "reason is required when decision is REJECT", path: ["reason"] }
  );
export type VerifyResidentBody = z.infer<typeof VerifyResidentBodySchema>;

// ---------------------------------------------------------------- response shapes

export const CondoRefSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  code: z.string(),
});

export const UnitRefSchema = z.object({
  id: z.string().uuid(),
  label: z.string(),
});

export const AuthUserSchema = z.object({
  id: z.string().uuid(),
  fullName: z.string(),
  roles: z.array(z.nativeEnum(Role)),
  preferredLanguage: z.nativeEnum(Language),
  status: z.nativeEnum(UserStatus),
  mustChangePassword: z.boolean(),
  condo: CondoRefSchema.nullable(),
  unit: UnitRefSchema.nullable(),
});
export type AuthUser = z.infer<typeof AuthUserSchema>;

export const AuthTokensSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  expiresIn: z.number().int().positive(),
});

export const LoginResponseSchema = AuthTokensSchema.extend({
  mustChangePassword: z.boolean(),
  user: AuthUserSchema,
});
export type LoginResponse = z.infer<typeof LoginResponseSchema>;

export const RegisterResponseSchema = z.object({
  id: z.string().uuid(),
  status: z.nativeEnum(UserStatus),
  message: z.string(),
});

export const UnitOptionSchema = z.object({
  id: z.string().uuid(),
  blockName: z.string(),
  floorNo: z.number().int(),
  unitNo: z.string(),
  label: z.string(),
});

export const PublicCondoUnitsResponseSchema = z.object({
  condo: z.object({
    id: z.string().uuid(),
    name: z.string(),
    code: z.string(),
  }),
  units: z.array(UnitOptionSchema),
});