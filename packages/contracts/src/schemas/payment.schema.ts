import { z } from "zod";
import { ChargeType, ChargeStatus, PaymentMethod, PaymentStatus } from "../enums";

// ---------------------------------------------------------------- Resident: Balance
export const BalanceChargeSchema = z.object({
  id: z.string().uuid(),
  type: z.nativeEnum(ChargeType),
  period: z.string().nullable(),
  amount: z.string(),
  paidAmount: z.string(),
  status: z.nativeEnum(ChargeStatus),
});

export const TreasuryAccountSchema = z.object({
  bankName: z.string().nullable(),
  accountNumber: z.string().nullable(),
  accountName: z.string().nullable(),
});

export const BalanceResponseSchema = z.object({
  unit: z.object({ id: z.string().uuid(), label: z.string() }),
  currency: z.string(),
  outstandingBalance: z.string(),
  treasuryAccount: TreasuryAccountSchema,
  openCharges: z.array(BalanceChargeSchema),
});

// ---------------------------------------------------------------- Resident: Create Payment
export const CreatePaymentBodySchema = z.object({
  referenceNumber: z.string().min(6).max(40),
  // Coerce numeric amount to string with 2 decimals; validate as money string
  amount: z.preprocess(
    (v) => (typeof v === "number" ? v.toFixed(2) : v),
    z.string().regex(/^\d+(\.\d{1,2})?$/, "Amount must be a valid monetary string (e.g. '1500.00')")
  ),
  method: z.nativeEnum(PaymentMethod),
  receiptUrl: z.string().url().optional(),
});
export type CreatePaymentBody = z.infer<typeof CreatePaymentBodySchema>;

export const PaymentResponseSchema = z.object({
  id: z.string().uuid(),
  status: z.nativeEnum(PaymentStatus),
  referenceNumber: z.string(),
  amount: z.string(),
  method: z.nativeEnum(PaymentMethod),
  createdAt: z.string(),
});

// ---------------------------------------------------------------- Admin: Approve Payment
export const AllocationSchema = z.object({
  chargeId: z.string().uuid(),
  amount: z.string(),
});

export const ApprovePaymentResponseSchema = PaymentResponseSchema.extend({
  approvedAt: z.string().nullable(),
  allocations: z.array(AllocationSchema),
  remainingBalance: z.string(),
});

// ---------------------------------------------------------------- Admin: Reject Payment
export const RejectPaymentBodySchema = z.object({
  reason: z.string().min(1).max(200),
});
export type RejectPaymentBody = z.infer<typeof RejectPaymentBodySchema>;