import type { Request, Response, NextFunction } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * POST /api/v1/admin/reset-demo
 * Condo Admin resets their own condo's transactional data:
 *  - deletes payment allocations for their condo
 *  - deletes ledger entries linked to payments in their condo
 *  - deletes payments in their condo
 *  - re-opens all charges (paidAmount=0, status=OPEN)
 *  - deletes payment-related notifications for residents in their condo
 *
 * Does NOT delete users, condos, blocks, units, announcements, reports, etc.
 */
export const resetCondoDemo = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const condoId = req.scope!.condoId;

    const result = await prisma.$transaction(async (tx) => {
      // 1. Allocations — only through charges belonging to this condo
      const allocations = await tx.paymentAllocation.deleteMany({
        where: { payment: { condoId } },
      });

      // 2. Ledger rows linked to payments in this condo
      const ledger = await tx.ledgerEntry.deleteMany({
        where: { condoId, paymentId: { not: null } },
      });

      // 3. Payments in this condo
      const payments = await tx.payment.deleteMany({ where: { condoId } });

      // 4. Re-open all charges in this condo
      const charges = await tx.charge.updateMany({
        where: { condoId },
        data: { paidAmount: "0.00", status: "OPEN" },
      });

      // 5. Payment-related notifications for this condo
      const notifications = await tx.notification.deleteMany({
        where: {
          condoId,
          type: { in: ["PAYMENT_CREATED", "PAYMENT_APPROVED", "PAYMENT_REJECTED"] },
        },
      });

      // 6. Audit log so it appears in recentActivity
      await tx.auditLog.create({
        data: {
          condoId,
          actorId: req.user!.id,
          action: "DEMO_RESET",
          entityType: "Condo",
          entityId: condoId,
          metadata: {
            paymentsDeleted: payments.count,
            allocationsDeleted: allocations.count,
            ledgerDeleted: ledger.count,
            chargesReopened: charges.count,
            notificationsDeleted: notifications.count,
          },
        },
      });

      return {
        paymentsDeleted: payments.count,
        allocationsDeleted: allocations.count,
        ledgerDeleted: ledger.count,
        chargesReopened: charges.count,
        notificationsDeleted: notifications.count,
      };
    });

    res.status(200).json({ message: "Condo demo reset complete", ...result });
  } catch (err) {
    next(err);
  }
};