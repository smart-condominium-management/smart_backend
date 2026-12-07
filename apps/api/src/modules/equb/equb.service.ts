import { PrismaClient, EqubStatus, EqubMemberStatus, DisbursementType, DisbursementStatus } from "@prisma/client";
import { AppError } from "../../lib/AppError";
import { ErrorCode } from "@smart-condo/contracts";
import type { CreateEqubBody } from "@smart-condo/contracts";
import crypto from "crypto";
import { emitToCondo } from "../../lib/socket";

const prisma = new PrismaClient();

export async function createEqub(adminId: string, condoId: string, body: CreateEqubBody) {
  return prisma.equb.create({
    data: {
      condoId,
      createdById: adminId,
      nameEn: body.name, // For simplicity, we just use nameEn. Real implementation would use AI.
      description: body.description,
      originalLang: body.originalLang,
      contributionAmount: body.contributionAmount,
      cycleDays: body.cycleDays,
      maxMembers: body.maxMembers,
      status: EqubStatus.OPEN,
    },
  });
}

export async function listEqubs(condoId: string) {
  const equbs = await prisma.equb.findMany({
    where: { condoId, deletedAt: null },
    include: { _count: { select: { members: { where: { status: EqubMemberStatus.APPROVED } } } } },
    orderBy: { createdAt: "desc" },
  });

  return equbs.map(e => ({
    id: e.id,
    name: e.nameEn,
    status: e.status,
    contributionAmount: e.contributionAmount.toFixed(2),
    cycleDays: e.cycleDays,
    maxMembers: e.maxMembers,
    currentRound: e.currentRound,
    memberCount: e._count.members,
  }));
}

export async function requestJoin(equbId: string, userId: string, condoId: string) {
  const equb = await prisma.equb.findUnique({ where: { id: equbId } });
  if (!equb || equb.condoId !== condoId) throw new AppError(ErrorCode.NOT_FOUND, 404, "Equb not found");
  if (equb.status !== EqubStatus.OPEN) throw new AppError(ErrorCode.INVALID_STATE, 409, "Equb is not open for joining");

  const existing = await prisma.equbMember.findUnique({ where: { equbId_userId: { equbId, userId } } });
  if (existing) throw new AppError(ErrorCode.INVALID_STATE, 409, "You have already requested to join");

  return prisma.equbMember.create({
    data: { condoId, equbId, userId, status: EqubMemberStatus.REQUESTED },
  });
}

export async function approveJoin(adminId: string, equbId: string, memberId: string, condoId: string) {
  const member = await prisma.equbMember.findUnique({ where: { id: memberId }, include: { equb: true } });
  if (!member || member.condoId !== condoId) throw new AppError(ErrorCode.NOT_FOUND, 404, "Member not found");
  if (member.status !== EqubMemberStatus.REQUESTED) throw new AppError(ErrorCode.INVALID_STATE, 409, "Member is not pending");

  const approvedCount = await prisma.equbMember.count({
    where: { equbId, status: EqubMemberStatus.APPROVED },
  });
  if (approvedCount >= member.equb.maxMembers) {
    throw new AppError(ErrorCode.INVALID_STATE, 409, "Equb is full");
  }

  const updated = await prisma.equbMember.update({
    where: { id: memberId },
    data: { status: EqubMemberStatus.APPROVED, decidedById: adminId, decidedAt: new Date() },
  });

  // If Equb reaches max members, set it to ACTIVE
  if (approvedCount + 1 === member.equb.maxMembers) {
    await prisma.equb.update({
      where: { id: equbId },
      data: { status: EqubStatus.ACTIVE, currentRound: 1 },
    });
  }

  return updated;
}

export async function drawWinner(adminId: string, equbId: string, condoId: string) {
  const equb = await prisma.equb.findUnique({
    where: { id: equbId },
    include: { members: { where: { status: EqubMemberStatus.APPROVED, wonRound: null } } },
  });
  if (!equb || equb.condoId !== condoId) throw new AppError(ErrorCode.NOT_FOUND, 404, "Equb not found");
  if (equb.status !== EqubStatus.ACTIVE) throw new AppError(ErrorCode.INVALID_STATE, 409, "Equb is not active");
  
  const candidates = equb.members;
  if (candidates.length === 0) throw new AppError(ErrorCode.INVALID_STATE, 409, "No eligible members left to win");

  // Cryptographic random draw
  const winnerIndex = crypto.randomInt(0, candidates.length);
  const winner = candidates[winnerIndex];

  const roundNo = equb.currentRound;
  const payoutAmount = Number(equb.contributionAmount) * equb.maxMembers;

  // Transaction: mark member as won, create round, create disbursement
  const result = await prisma.$transaction(async (tx) => {
    await tx.equbMember.update({
      where: { id: winner.id },
      data: { wonRound: roundNo },
    });

    const round = await tx.equbRound.create({
      data: {
        condoId,
        equbId,
        roundNo,
        dueDate: new Date(Date.now() + equb.cycleDays * 24 * 60 * 60 * 1000),
        status: "DRAWN",
        winnerId: winner.userId,
        payoutAmount: payoutAmount.toFixed(2),
        drawnAt: new Date(),
      },
    });

    await tx.disbursement.create({
      data: {
        condoId,
        type: DisbursementType.EQUB_PAYOUT,
        recipientId: winner.userId,
        requestedById: adminId,
        amount: payoutAmount.toFixed(2),
        status: DisbursementStatus.PAID,
        reference: `EQUB-${roundNo}-${Date.now()}`,
        equbRoundId: round.id,
        paidAt: new Date(),
      },
    });

    // Increment round, check if done
    const isFinished = equb.currentRound >= equb.maxMembers;
    await tx.equb.update({
      where: { id: equbId },
      data: { 
        currentRound: isFinished ? equb.currentRound : equb.currentRound + 1,
        status: isFinished ? EqubStatus.COMPLETED : EqubStatus.ACTIVE,
      },
    });

    return { roundNo, winnerId: winner.userId, payoutAmount: payoutAmount.toFixed(2) };
  });

  // Fetch winner name for response
  const winnerUser = await prisma.user.findUnique({ where: { id: winner.userId } });
  
  emitToCondo(condoId, "equb:winner_drawn", { equbId, ...result, winnerName: winnerUser?.fullName });

  return { ...result, winnerName: winnerUser?.fullName || "Unknown", message: "Winner drawn successfully" };
}