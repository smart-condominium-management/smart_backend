import { PrismaClient, PaymentStatus, ChargeStatus, LedgerAccount } from "@prisma/client";
import { AppError } from "../../lib/AppError";
import { ErrorCode } from "@smart-condo/contracts";
import type { CreatePaymentBody, RejectPaymentBody } from "@smart-condo/contracts";
import crypto from "crypto";
import { emitToUser, emitToCondo } from "../../lib/socket";

const prisma = new PrismaClient();

// ---------------------------------------------------------------- resident: balance

export async function getResidentBalance(userId: string, condoId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { unit: { include: { block: true } }, condo: true },
  });
  if (!user || !user.unit || !user.condo) {
    throw new AppError(ErrorCode.NOT_FOUND, 404, "User or unit not found");
  }

  const openCharges = await prisma.charge.findMany({
    where: {
      userId,
      condoId,
      status: { in: [ChargeStatus.OPEN, ChargeStatus.PARTIAL] },
    },
    orderBy: { dueDate: "asc" },
  });

  let outstanding = 0;
  const formattedCharges = openCharges.map((c) => {
    const remaining = Number(c.amount) - Number(c.paidAmount);
    outstanding += remaining;
    return {
      id: c.id,
      type: c.type,
      period: c.period,
      amount: c.amount.toFixed(2),
      paidAmount: c.paidAmount.toFixed(2),
      status: c.status,
    };
  });

  return {
    unit: {
      id: user.unit.id,
      label: `${user.unit.block.name} - Floor ${user.unit.floorNo} - Unit ${user.unit.unitNo}`,
    },
    currency: "ETB",
    outstandingBalance: outstanding.toFixed(2),
    treasuryAccount: {
      bankName: user.condo.treasuryBankName,
      accountNumber: user.condo.treasuryAccountNumber,
      accountName: user.condo.treasuryAccountName,
    },
    openCharges: formattedCharges,
  };
}

// ---------------------------------------------------------------- resident: create payment

export async function createPayment(
  userId: string,
  condoId: string,
  idempotencyKey: string | undefined,
  body: CreatePaymentBody
) {
  if (idempotencyKey) {
    const existing = await prisma.payment.findUnique({
      where: { userId_idempotencyKey: { userId, idempotencyKey } },
    });
    if (existing) {
      return {
        id: existing.id,
        status: existing.status,
        referenceNumber: existing.referenceNumber,
        amount: existing.amount.toFixed(2),
        method: existing.method,
        createdAt: existing.createdAt.toISOString(),
      };
    }
  }

  const duplicateRef = await prisma.payment.findUnique({
    where: { condoId_referenceNumber: { condoId, referenceNumber: body.referenceNumber } },
  });
  if (duplicateRef) {
    throw new AppError(ErrorCode.DUPLICATE_REFERENCE, 409, "This reference number has already been submitted");
  }

  const balance = await getResidentBalance(userId, condoId);
  const amountNum = Number(body.amount);
  if (amountNum > Number(balance.outstandingBalance)) {
    throw new AppError(ErrorCode.AMOUNT_EXCEEDS_BALANCE, 400, "Payment amount exceeds outstanding balance");
  }

      const payment = await prisma.payment.create({
      data: {
        condoId,
        userId,
        amount: body.amount,
        method: body.method,
        referenceNumber: body.referenceNumber,
        idempotencyKey,
        provider: "MANUAL",
        status: PaymentStatus.PENDING,
        receiptUrl: body.receiptUrl ?? null, // NEW
      },
    });

  return {
    id: payment.id,
    status: payment.status,
    referenceNumber: payment.referenceNumber,
    amount: payment.amount.toFixed(2),
    method: payment.method,
    createdAt: payment.createdAt.toISOString(),
  };
}

// ---------------------------------------------------------------- admin: approve payment

export async function approvePayment(adminId: string, adminCondoId: string, paymentId: string) {
  // 🔥 We run the transaction, and capture the result OUTSIDE the transaction scope.
  const result = await prisma.$transaction(async (tx) => {
    // 1. Lock the payment row
    const paymentRows = await tx.$queryRaw<any[]>`
      SELECT * FROM "payments" 
      WHERE id = ${paymentId} AND "condoId" = ${adminCondoId}
      FOR UPDATE
    `;
    
    if (paymentRows.length === 0) {
      throw new AppError(ErrorCode.NOT_FOUND, 404, "Payment not found");
    }

    const payment = await tx.payment.findUnique({
      where: { id: paymentId },
      include: { payer: true },
    });

    if (!payment) throw new AppError(ErrorCode.NOT_FOUND, 404, "Payment not found");
    
    if (payment.status !== PaymentStatus.PENDING) {
      throw new AppError(ErrorCode.INVALID_STATE, 409, "Payment is not pending");
    }

    const openCharges = await tx.charge.findMany({
      where: {
        userId: payment.userId,
        condoId: adminCondoId,
        status: { in: [ChargeStatus.OPEN, ChargeStatus.PARTIAL] },
      },
      orderBy: { dueDate: "asc" },
    });

    let remainingPayment = Number(payment.amount);
    const allocations: { chargeId: string; amount: string }[] = [];

    for (const charge of openCharges) {
      if (remainingPayment <= 0) break;

      const chargeRemaining = Number(charge.amount) - Number(charge.paidAmount);
      const allocateAmount = Math.min(remainingPayment, chargeRemaining);

      if (allocateAmount > 0) {
        const newPaidAmount = Number(charge.paidAmount) + allocateAmount;
        const newStatus = newPaidAmount >= Number(charge.amount) ? ChargeStatus.PAID : ChargeStatus.PARTIAL;

        await tx.charge.update({
          where: { id: charge.id },
          data: { paidAmount: newPaidAmount.toFixed(2), status: newStatus },
        });

        await tx.paymentAllocation.create({
          data: { paymentId: payment.id, chargeId: charge.id, amount: allocateAmount.toFixed(2) },
        });

        allocations.push({ chargeId: charge.id, amount: allocateAmount.toFixed(2) });
        remainingPayment -= allocateAmount;
      }
    }

    const journalId = crypto.randomUUID();
    await tx.ledgerEntry.createMany({
      data: [
        {
          condoId: adminCondoId,
          journalId,
          account: LedgerAccount.TREASURY_CASH,
          debit: payment.amount,
          credit: "0.00",
          paymentId: payment.id,
          memo: `Payment approved: ${payment.referenceNumber}`,
        },
        {
          condoId: adminCondoId,
          journalId,
          account: LedgerAccount.RESIDENT_RECEIVABLE,
          debit: "0.00",
          credit: payment.amount,
          paymentId: payment.id,
          memo: `Payment approved: ${payment.referenceNumber}`,
        },
      ],
    });

    const updatedPayment = await tx.payment.update({
      where: { id: payment.id },
      data: { status: PaymentStatus.APPROVED, approvedById: adminId, approvedAt: new Date() },
    });

    await tx.auditLog.create({
      data: {
        condoId: adminCondoId,
        actorId: adminId,
        action: "PAYMENT_APPROVED",
        entityType: "Payment",
        entityId: payment.id,
        metadata: { allocations, journalId },
      },
    });

    const newBalance = await tx.charge.aggregate({
      where: {
        userId: payment.userId,
        condoId: adminCondoId,
        status: { in: [ChargeStatus.OPEN, ChargeStatus.PARTIAL] },
      },
      _sum: { amount: true, paidAmount: true },
    });

    const remainingBalance = Number(newBalance._sum.amount || 0) - Number(newBalance._sum.paidAmount || 0);

    return {
      id: updatedPayment.id,
      status: updatedPayment.status,
      referenceNumber: updatedPayment.referenceNumber,
      amount: updatedPayment.amount.toFixed(2),
      method: updatedPayment.method,
      createdAt: updatedPayment.createdAt.toISOString(),
      approvedAt: updatedPayment.approvedAt?.toISOString() || null,
      allocations,
      remainingBalance: remainingBalance.toFixed(2),
      _residentId: payment.userId, // passing this out for the socket emit
    };
  });

  // 🔥 Socket emit is OUTSIDE the transaction.
  const { _residentId, ...responseBody } = result;
  emitToUser(_residentId, "payment:approved", responseBody);
  emitToCondo(adminCondoId, "payment:updated", { id: responseBody.id, status: "APPROVED" });

  return responseBody;
}

// ---------------------------------------------------------------- admin: reject payment

export async function rejectPayment(
  adminId: string,
  adminCondoId: string,
  paymentId: string,
  body: RejectPaymentBody
) {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
  });

  if (!payment || payment.condoId !== adminCondoId) {
    throw new AppError(ErrorCode.NOT_FOUND, 404, "Payment not found");
  }

  if (payment.status !== PaymentStatus.PENDING) {
    throw new AppError(ErrorCode.INVALID_STATE, 409, "Payment is not pending");
  }

  const updated = await prisma.payment.update({
    where: { id: paymentId },
    data: {
      status: PaymentStatus.REJECTED,
      rejectionReason: body.reason,
      approvedById: adminId,
      approvedAt: new Date(),
    },
  });

  emitToUser(payment.userId, "payment:rejected", {
    id: updated.id,
    reason: body.reason,
  });

  return updated;
}

// ---------------------------------------------------------------- resident/admin: lists

export async function getMyPayments(userId: string, status?: PaymentStatus) {
  return await prisma.payment.findMany({
    where: { userId, ...(status ? { status } : {}) },
    orderBy: { createdAt: "desc" },
  });
}

export async function getCondoPayments(condoId: string, status?: PaymentStatus) {
  return await prisma.payment.findMany({
    where: { condoId, ...(status ? { status } : {}) },
    include: { payer: { select: { fullName: true, unit: { select: { unitNo: true } } } } },
    orderBy: { createdAt: "desc" },
  });
}
export async function recordCashPayment(adminId: string, condoId: string, body: { userId: string, amount: string }) {
  const user = await prisma.user.findFirst({ where: { id: body.userId, condoId } });
  if (!user) throw new AppError(ErrorCode.NOT_FOUND, 404, "Resident not found");

  const payment = await prisma.payment.create({
    data: {
      condoId, userId: body.userId, amount: body.amount, method: "CASH",
      referenceNumber: `CASH-${Date.now()}`, provider: "MANUAL",
      status: "APPROVED", approvedById: adminId, approvedAt: new Date(),
    }
  });
  return payment;
}