import { PrismaClient, IddirStatus, IddirMemberStatus, IddirClaimStatus, DisbursementType, DisbursementStatus, ChargeType, ChargeScope } from "@prisma/client";
import { AppError } from "../../lib/AppError";
import { ErrorCode } from "@smart-condo/contracts";
import type { CreateIddirBody, CreateClaimBody, ApproveClaimBody } from "@smart-condo/contracts";
import { emitToCondo } from "../../lib/socket";
import { getPagination, paginated } from "../../lib/pagination";
import type { Request } from "express";

const prisma = new PrismaClient();

export async function createIddir(adminId: string, condoId: string, body: CreateIddirBody & { leaderId?: string }) {
  return prisma.iddir.create({
    data: {
      condoId,
      createdById: adminId,
      leaderId: body.leaderId || adminId,
      name: body.name,
      description: body.description,
      monthlyContribution: body.monthlyContribution,
      status: IddirStatus.ACTIVE,
    },
  });
}

export async function listIddirs(condoId: string) {
  return prisma.iddir.findMany({
    where: { condoId, deletedAt: null },
    include: { _count: { select: { members: { where: { status: IddirMemberStatus.APPROVED } } } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function requestJoin(iddirId: string, userId: string, condoId: string) {
  const iddir = await prisma.iddir.findUnique({ where: { id: iddirId } });
  if (!iddir || iddir.condoId !== condoId) throw new AppError(ErrorCode.NOT_FOUND, 404, "Iddir not found");
  if (iddir.status !== IddirStatus.ACTIVE) throw new AppError(ErrorCode.INVALID_STATE, 409, "Iddir is not active");

  const existing = await prisma.iddirMember.findUnique({ where: { iddirId_userId: { iddirId, userId } } });
  if (existing) throw new AppError(ErrorCode.INVALID_STATE, 409, "You have already requested to join");

  return prisma.iddirMember.create({
    data: { condoId, iddirId, userId, status: IddirMemberStatus.REQUESTED },
  });
}

export async function approveJoin(adminId: string, iddirId: string, memberId: string, condoId: string) {
  const member = await prisma.iddirMember.findUnique({ where: { id: memberId } });
  if (!member || member.condoId !== condoId) throw new AppError(ErrorCode.NOT_FOUND, 404, "Member not found");
  if (member.status !== IddirMemberStatus.REQUESTED) throw new AppError(ErrorCode.INVALID_STATE, 409, "Member is not pending");

  return prisma.iddirMember.update({
    where: { id: memberId },
    data: { status: IddirMemberStatus.APPROVED, decidedById: adminId, decidedAt: new Date(), joinedAt: new Date() },
  });
}

export async function generateDues(adminId: string, iddirId: string, condoId: string, period: string) {
  const iddir = await prisma.iddir.findUnique({
    where: { id: iddirId },
    include: { members: { where: { status: IddirMemberStatus.APPROVED } } },
  });
  if (!iddir || iddir.condoId !== condoId) throw new AppError(ErrorCode.NOT_FOUND, 404, "Iddir not found");

  const batch = await prisma.chargeBatch.create({
    data: {
      condoId,
      createdById: adminId,
      type: ChargeType.IDDIR_DUE,
      period,
      amount: iddir.monthlyContribution,
      scope: ChargeScope.ALL_ACTIVE,
      chargeCount: iddir.members.length,
    },
  });

  let created = 0;
  for (const member of iddir.members) {
    try {
      await prisma.charge.create({
        data: {
          condoId,
          userId: member.userId,
          type: ChargeType.IDDIR_DUE,
          period,
          amount: iddir.monthlyContribution,
          status: "OPEN",
          iddirId,
          batchId: batch.id,
        },
      });
      created++;
    } catch {
      // unique constraint on (userId, period, iddirId) — ignore duplicates
    }
  }

  return { message: `Generated ${created} charges for period ${period}`, batchId: batch.id };
}

export async function createClaim(iddirId: string, userId: string, condoId: string, body: CreateClaimBody) {
  const iddir = await prisma.iddir.findUnique({ where: { id: iddirId } });
  if (!iddir || iddir.condoId !== condoId) throw new AppError(ErrorCode.NOT_FOUND, 404, "Iddir not found");

  const member = await prisma.iddirMember.findUnique({
    where: { iddirId_userId: { iddirId, userId } },
  });
  if (!member || member.status !== IddirMemberStatus.APPROVED) {
    throw new AppError(ErrorCode.FORBIDDEN, 403, "You must be an approved member to claim");
  }

  return prisma.iddirClaim.create({
    data: {
      condoId,
      iddirId,
      claimantId: userId,
      type: body.type,
      reason: body.reason,
      description: body.description,
      amountRequested: body.amountRequested,
      status: IddirClaimStatus.SUBMITTED,
    },
  });
}

export async function listClaims(req: Request, iddirId: string, condoId: string) {
  const p = getPagination(req);
  const where = { iddirId, condoId };
  const [data, total] = await Promise.all([
    prisma.iddirClaim.findMany({
      where,
      include: { claimant: { select: { fullName: true, phoneNumber: true } } },
      orderBy: { createdAt: "desc" },
      skip: p.skip,
      take: p.limit,
    }),
    prisma.iddirClaim.count({ where }),
  ]);
  return paginated(data, total, p);
}

export async function approveClaim(adminId: string, iddirId: string, claimId: string, condoId: string, body: ApproveClaimBody) {
  const claim = await prisma.iddirClaim.findUnique({ where: { id: claimId } });
  if (!claim || claim.condoId !== condoId) throw new AppError(ErrorCode.NOT_FOUND, 404, "Claim not found");
  if (claim.status !== IddirClaimStatus.SUBMITTED) throw new AppError(ErrorCode.INVALID_STATE, 409, "Claim is not pending");

  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.iddirClaim.update({
      where: { id: claimId },
      data: {
        status: IddirClaimStatus.PAID,
        amountApproved: body.amountApproved,
        decidedById: adminId,
        decidedAt: new Date(),
        adminNote: body.adminNote,
      },
    });

    const disbursement = await tx.disbursement.create({
      data: {
        condoId,
        type: DisbursementType.IDDIR_CLAIM,
        recipientId: claim.claimantId,
        requestedById: adminId,
        amount: body.amountApproved,
        status: DisbursementStatus.PAID,
        reference: `IDDIR-${claimId.slice(0, 8)}-${Date.now()}`,
        iddirClaimId: claimId,
        paidAt: new Date(),
      },
    });

    return { updated, disbursement };
  });

  emitToCondo(condoId, "iddir:claim_approved", {
    claimId,
    claimantId: claim.claimantId,
    amount: body.amountApproved,
  });

  return result.updated;
}

// ---------------------------------------------------------------- NEW: join-requests list

export async function listJoinRequests(req: Request, iddirId: string, condoId: string) {
  const p = getPagination(req);
  const where = { iddirId, condoId, status: "REQUESTED" as const };
  const [data, total] = await Promise.all([
    prisma.iddirMember.findMany({
      where,
      include: { user: { select: { id: true, fullName: true, phoneNumber: true } } },
      orderBy: { requestedAt: "desc" },
      skip: p.skip,
      take: p.limit,
    }),
    prisma.iddirMember.count({ where }),
  ]);
  return paginated(data, total, p);
}