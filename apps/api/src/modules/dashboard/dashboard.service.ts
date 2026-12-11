import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function getAdminDashboard(condoId: string) {
  // 1. Top cards
  const [pendingPayments, pendingResidents, openClaims] = await Promise.all([
    prisma.payment.count({ where: { condoId, status: "PENDING" } }),
    prisma.user.count({ where: { condoId, status: "PENDING_ACTIVATION", deletedAt: null } }),
    prisma.iddirClaim.count({ where: { condoId, status: "SUBMITTED" } }),
  ]);

  // 2. Needs Attention (Latest 5 items across different modules)
  const [recentClaims, recentReports, recentEqubs] = await Promise.all([
    prisma.iddirClaim.findMany({ where: { condoId, status: "SUBMITTED" }, take: 2, orderBy: { createdAt: "desc" }, include: { claimant: { select: { fullName: true } } } }),
    prisma.report.findMany({ where: { condoId, status: "REPORTED" }, take: 2, orderBy: { createdAt: "desc" } }),
    prisma.equb.findMany({ where: { condoId, status: "ACTIVE" }, take: 1 }),
  ]);

  // 3. Latest 5 payments needing approval
  const paymentsToApprove = await prisma.payment.findMany({
    where: { condoId, status: "PENDING" },
    take: 4,
    orderBy: { createdAt: "desc" },
    include: { payer: { select: { fullName: true, unit: { include: { block: true } } } } },
  });

  // 4. Recent Activity (Latest Audit Logs)
  const recentActivity = await prisma.auditLog.findMany({
    where: { condoId },
    take: 5,
    orderBy: { createdAt: "desc" },
    include: { actor: { select: { fullName: true } } },
  });

  return {
    stats: { pendingPayments, pendingResidents, openClaims },
    needsAttention: {
      claims: recentClaims,
      reports: recentReports,
      equbs: recentEqubs,
    },
    paymentsToApprove,
    recentActivity,
  };
}