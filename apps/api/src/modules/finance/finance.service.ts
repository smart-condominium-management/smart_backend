import { PrismaClient, PaymentStatus, ChargeStatus, LedgerAccount } from "@prisma/client";
import { AppError } from "../../lib/AppError";
import { ErrorCode } from "@smart-condo/contracts";
import type { CreatePaymentBody, RejectPaymentBody } from "@smart-condo/contracts";
import crypto from "crypto";
import { emitToUser, emitToCondo } from "../../lib/socket";
import { getPagination, paginated } from "../../lib/pagination";
import type { Request } from "express";

const prisma = new PrismaClient();

// Helper: normalise "100" / 100 / "100.5" → "100.50"
function normalizeMoney(input: string | number): string {
  const n = Number(input);
  if (!Number.isFinite(n) || n < 0) throw new AppError(ErrorCode.VALIDATION_ERROR, 400, "Invalid amount");
  return n.toFixed(2);
}

export async function getResidentBalance(userId: string, condoId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, include: { unit: { include: { block: true } }, condo: true } });
  if (!user || !user.unit || !user.condo) throw new AppError(ErrorCode.NOT_FOUND, 404, "User or unit not found");
  const openCharges = await prisma.charge.findMany({ where: { userId, condoId, status: { in: [ChargeStatus.OPEN, ChargeStatus.PARTIAL] } }, orderBy: { dueDate: "asc" } });
  let outstanding = 0;
  const formattedCharges = openCharges.map((c) => {
    outstanding += Number(c.amount) - Number(c.paidAmount);
    return { id: c.id, type: c.type, period: c.period, amount: c.amount.toFixed(2), paidAmount: c.paidAmount.toFixed(2), status: c.status };
  });
  return { unit: { id: user.unit.id, label: `${user.unit.block.name} - Floor ${user.unit.floorNo} - Unit ${user.unit.unitNo}` }, currency: "ETB", outstandingBalance: outstanding.toFixed(2), treasuryAccount: { bankName: user.condo.treasuryBankName, accountNumber: user.condo.treasuryAccountNumber, accountName: user.condo.treasuryAccountName }, openCharges: formattedCharges };
}

export async function createPayment(userId: string, condoId: string, idempotencyKey: string | undefined, body: CreatePaymentBody) {
  if (idempotencyKey) {
    const existing = await prisma.payment.findUnique({ where: { userId_idempotencyKey: { userId, idempotencyKey } } });
    if (existing) return { id: existing.id, status: existing.status, referenceNumber: existing.referenceNumber, amount: existing.amount.toFixed(2), method: existing.method, createdAt: existing.createdAt.toISOString() };
  }
  const duplicateRef = await prisma.payment.findUnique({ where: { condoId_referenceNumber: { condoId, referenceNumber: body.referenceNumber } } });
  if (duplicateRef) throw new AppError(ErrorCode.DUPLICATE_REFERENCE, 409, "This reference number has already been submitted");

  const normalizedAmount = normalizeMoney(body.amount);

  const balance = await getResidentBalance(userId, condoId);
  if (Number(normalizedAmount) > Number(balance.outstandingBalance)) throw new AppError(ErrorCode.AMOUNT_EXCEEDS_BALANCE, 400, "Payment amount exceeds outstanding balance");

  const payment = await prisma.payment.create({
    data: { condoId, userId, amount: normalizedAmount, method: body.method, referenceNumber: body.referenceNumber, idempotencyKey, provider: "MANUAL", status: PaymentStatus.PENDING, receiptUrl: body.receiptUrl ?? null },
  });
  return { id: payment.id, status: payment.status, referenceNumber: payment.referenceNumber, amount: payment.amount.toFixed(2), method: payment.method, createdAt: payment.createdAt.toISOString() };
}

export async function approvePayment(adminId: string, adminCondoId: string, paymentId: string) {
  const result = await prisma.$transaction(async (tx) => {
    const paymentRows = await tx.$queryRaw<any[]>`SELECT * FROM "payments" WHERE id = ${paymentId} AND "condoId" = ${adminCondoId} FOR UPDATE`;
    if (paymentRows.length === 0) throw new AppError(ErrorCode.NOT_FOUND, 404, "Payment not found");
    const payment = await tx.payment.findUnique({ where: { id: paymentId }, include: { payer: true } });
    if (!payment) throw new AppError(ErrorCode.NOT_FOUND, 404, "Payment not found");
    if (payment.status !== PaymentStatus.PENDING) throw new AppError(ErrorCode.INVALID_STATE, 409, "Payment is not pending");

    const openCharges = await tx.charge.findMany({ where: { userId: payment.userId, condoId: adminCondoId, status: { in: [ChargeStatus.OPEN, ChargeStatus.PARTIAL] } }, orderBy: { dueDate: "asc" } });
    if (openCharges.length === 0) {
      throw new AppError(ErrorCode.INVALID_STATE, 409, "No open charges to allocate this payment");
    }

    let remainingPayment = Number(payment.amount);
    const allocations: { chargeId: string; amount: string }[] = [];
    for (const charge of openCharges) {
      if (remainingPayment <= 0) break;
      const chargeRemaining = Number(charge.amount) - Number(charge.paidAmount);
      const allocateAmount = Math.min(remainingPayment, chargeRemaining);
      if (allocateAmount > 0) {
        const newPaidAmount = Number(charge.paidAmount) + allocateAmount;
        const newStatus = newPaidAmount >= Number(charge.amount) ? ChargeStatus.PAID : ChargeStatus.PARTIAL;
        await tx.charge.update({ where: { id: charge.id }, data: { paidAmount: newPaidAmount.toFixed(2), status: newStatus } });
        await tx.paymentAllocation.create({ data: { paymentId: payment.id, chargeId: charge.id, amount: allocateAmount.toFixed(2) } });
        allocations.push({ chargeId: charge.id, amount: allocateAmount.toFixed(2) });
        remainingPayment -= allocateAmount;
      }
    }

    const journalId = crypto.randomUUID();
    await tx.ledgerEntry.createMany({ data: [
      { condoId: adminCondoId, journalId, account: LedgerAccount.TREASURY_CASH, debit: payment.amount, credit: "0.00", paymentId: payment.id, memo: `Payment approved: ${payment.referenceNumber}` },
      { condoId: adminCondoId, journalId, account: LedgerAccount.RESIDENT_RECEIVABLE, debit: "0.00", credit: payment.amount, paymentId: payment.id, memo: `Payment approved: ${payment.referenceNumber}` },
    ]});

    const updatedPayment = await tx.payment.update({ where: { id: payment.id }, data: { status: PaymentStatus.APPROVED, approvedById: adminId, approvedAt: new Date() } });
    await tx.auditLog.create({ data: { condoId: adminCondoId, actorId: adminId, action: "PAYMENT_APPROVED", entityType: "Payment", entityId: payment.id, metadata: { allocations, journalId } } });

    const newBalance = await tx.charge.aggregate({ where: { userId: payment.userId, condoId: adminCondoId, status: { in: [ChargeStatus.OPEN, ChargeStatus.PARTIAL] } }, _sum: { amount: true, paidAmount: true } });
    const remainingBalance = Number(newBalance._sum.amount || 0) - Number(newBalance._sum.paidAmount || 0);

    return { id: updatedPayment.id, status: updatedPayment.status, referenceNumber: updatedPayment.referenceNumber, amount: updatedPayment.amount.toFixed(2), method: updatedPayment.method, createdAt: updatedPayment.createdAt.toISOString(), approvedAt: updatedPayment.approvedAt?.toISOString() || null, allocations, remainingBalance: remainingBalance.toFixed(2), _residentId: payment.userId };
  });

  const { _residentId, ...responseBody } = result;
  emitToUser(_residentId, "payment:approved", responseBody);
  emitToCondo(adminCondoId, "payment:updated", { id: responseBody.id, status: "APPROVED" });
  return responseBody;
}

export async function rejectPayment(adminId: string, adminCondoId: string, paymentId: string, body: RejectPaymentBody) {
  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment || payment.condoId !== adminCondoId) throw new AppError(ErrorCode.NOT_FOUND, 404, "Payment not found");
  if (payment.status !== PaymentStatus.PENDING) throw new AppError(ErrorCode.INVALID_STATE, 409, "Payment is not pending");
  const updated = await prisma.payment.update({ where: { id: paymentId }, data: { status: PaymentStatus.REJECTED, rejectionReason: body.reason, approvedById: adminId, approvedAt: new Date() } });
  emitToUser(payment.userId, "payment:rejected", { id: updated.id, reason: body.reason });
  return updated;
}

// ---------------------------------------------------------------- cash payment — FULL allocation + ledger

export async function recordCashPayment(adminId: string, condoId: string, body: { userId: string; amount: string | number }) {
  const user = await prisma.user.findFirst({ where: { id: body.userId, condoId } });
  if (!user) throw new AppError(ErrorCode.NOT_FOUND, 404, "Resident not found");

  const normalizedAmount = normalizeMoney(body.amount);

  const balance = await getResidentBalance(body.userId, condoId);
  if (Number(normalizedAmount) > Number(balance.outstandingBalance)) {
    throw new AppError(ErrorCode.AMOUNT_EXCEEDS_BALANCE, 400, "Cash amount exceeds outstanding balance");
  }

  return prisma.$transaction(async (tx) => {
    // 1. Payment — created as APPROVED because admin is recording cash
    const payment = await tx.payment.create({
      data: {
        condoId,
        userId: body.userId,
        amount: normalizedAmount,
        method: "CASH",
        referenceNumber: `CASH-${Date.now()}`,
        provider: "MANUAL",
        status: PaymentStatus.APPROVED,
        approvedById: adminId,
        approvedAt: new Date(),
      },
    });

    // 2. Allocate FIFO
    const openCharges = await tx.charge.findMany({
      where: { userId: body.userId, condoId, status: { in: [ChargeStatus.OPEN, ChargeStatus.PARTIAL] } },
      orderBy: { dueDate: "asc" },
    });

    let remaining = Number(normalizedAmount);
    const allocations: { chargeId: string; amount: string }[] = [];

    for (const charge of openCharges) {
      if (remaining <= 0) break;
      const chargeRemaining = Number(charge.amount) - Number(charge.paidAmount);
      const alloc = Math.min(remaining, chargeRemaining);
      if (alloc > 0) {
        const newPaid = Number(charge.paidAmount) + alloc;
        const newStatus = newPaid >= Number(charge.amount) ? ChargeStatus.PAID : ChargeStatus.PARTIAL;
        await tx.charge.update({ where: { id: charge.id }, data: { paidAmount: newPaid.toFixed(2), status: newStatus } });
        await tx.paymentAllocation.create({ data: { paymentId: payment.id, chargeId: charge.id, amount: alloc.toFixed(2) } });
        allocations.push({ chargeId: charge.id, amount: alloc.toFixed(2) });
        remaining -= alloc;
      }
    }

    // 3. Ledger journal
    const journalId = crypto.randomUUID();
    await tx.ledgerEntry.createMany({
      data: [
        { condoId, journalId, account: LedgerAccount.TREASURY_CASH, debit: normalizedAmount, credit: "0.00", paymentId: payment.id, memo: `Cash payment ${payment.referenceNumber}` },
        { condoId, journalId, account: LedgerAccount.RESIDENT_RECEIVABLE, debit: "0.00", credit: normalizedAmount, paymentId: payment.id, memo: `Cash payment ${payment.referenceNumber}` },
      ],
    });

    await tx.auditLog.create({
      data: {
        condoId,
        actorId: adminId,
        action: "CASH_PAYMENT_RECORDED",
        entityType: "Payment",
        entityId: payment.id,
        metadata: { allocations, journalId, userId: body.userId },
      },
    });

    return {
      id: payment.id,
      status: payment.status,
      referenceNumber: payment.referenceNumber,
      amount: payment.amount.toFixed(2),
      method: payment.method,
      allocations,
      createdAt: payment.createdAt.toISOString(),
    };
  });
}

export async function getMyPayments(req: Request, userId: string, status?: PaymentStatus) {
  const p = getPagination(req);
  const where = { userId, ...(status ? { status } : {}) };
  const [data, total] = await Promise.all([
    prisma.payment.findMany({ where, orderBy: { createdAt: "desc" }, skip: p.skip, take: p.limit }),
    prisma.payment.count({ where }),
  ]);
  return paginated(data, total, p);
}

export async function getCondoPayments(req: Request, condoId: string, status?: PaymentStatus) {
  const p = getPagination(req);
  const where = { condoId, ...(status ? { status } : {}) };
  const [data, total] = await Promise.all([
    prisma.payment.findMany({ where, include: { payer: { select: { fullName: true, unit: { select: { unitNo: true } } } } }, orderBy: { createdAt: "desc" }, skip: p.skip, take: p.limit }),
    prisma.payment.count({ where }),
  ]);
  return paginated(data, total, p);
}