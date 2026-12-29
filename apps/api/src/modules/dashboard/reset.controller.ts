import type { Request, Response, NextFunction } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

/**
 * POST /api/v1/admin/dashboard/reset-demo
 *
 * Condo Admin resets their condo's transactional data AND re-seeds canonical demo rows:
 *  - deletes payment allocations, ledger entries, payments, notifications
 *  - reopens all charges
 *  - re-creates the canonical seed charges if they are missing:
 *      - Resident One (+251911000101): GUARD_FEE 500 + SERVICE_CHARGE 1000 (2027-01)
 *      - Resident Four (+251911000104): GUARD_FEE 500 (2027-01)
 *  - re-creates the two pending payments if they are missing:
 *      - FT26330ABC12 1500.00 CBE for Resident One
 *      - FT26330ABC99 500.00 TELEBIRR for Resident Four
 *
 * Idempotent: safe to call multiple times. Canonical residents are matched by
 * phone number; anything else the admin created via the API is preserved
 * (only payments/charges are touched).
 */
export const resetCondoDemo = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const condoId = req.scope!.condoId;

    const result = await prisma.$transaction(async (tx) => {
      // 1. Wipe transactional data for this condo
      const allocations = await tx.paymentAllocation.deleteMany({
        where: { payment: { condoId } },
      });
      const ledger = await tx.ledgerEntry.deleteMany({
        where: { condoId, paymentId: { not: null } },
      });
      const payments = await tx.payment.deleteMany({ where: { condoId } });
      const notifications = await tx.notification.deleteMany({
        where: {
          condoId,
          type: { in: ["PAYMENT_CREATED", "PAYMENT_APPROVED", "PAYMENT_REJECTED"] },
        },
      });

      // 2. Reopen any remaining charges
      const chargesReopened = await tx.charge.updateMany({
        where: { condoId },
        data: { paidAmount: "0.00", status: "OPEN" },
      });

      // 3. Re-seed canonical charges + pending payments.
      //    Matched by seed-convention phone numbers.
      const resident1 = await tx.user.findFirst({
        where: { condoId, phoneNumber: "+251911000101" },
      });
      const resident4 = await tx.user.findFirst({
        where: { condoId, phoneNumber: "+251911000104" },
      });

      let chargesRecreated = 0;
      let paymentsRecreated = 0;

      if (resident1) {
        // Recreate the two canonical charges for Resident One (500 + 1000)
        for (const spec of [
          { type: "GUARD_FEE" as const, amount: "500.00" },
          { type: "SERVICE_CHARGE" as const, amount: "1000.00" },
        ]) {
          const existing = await tx.charge.findFirst({
            where: { userId: resident1.id, type: spec.type, period: "2027-01" },
          });
          if (!existing) {
            await tx.charge.create({
              data: {
                condoId,
                userId: resident1.id,
                type: spec.type,
                period: "2027-01",
                dueDate: new Date("2027-01-31T00:00:00.000Z"),
                amount: spec.amount,
                status: "OPEN",
              },
            });
            chargesRecreated++;
          }
        }

        // Recreate FT26330ABC12 (1500.00 CBE)
        const existingPayment = await tx.payment.findFirst({
          where: { condoId, referenceNumber: "FT26330ABC12" },
        });
        if (!existingPayment) {
          await tx.payment.create({
            data: {
              condoId,
              userId: resident1.id,
              amount: "1500.00",
              method: "CBE",
              referenceNumber: "FT26330ABC12",
              status: "PENDING",
              provider: "MANUAL",
            },
          });
          paymentsRecreated++;
        }
      }

      if (resident4) {
        // Recreate the canonical charge for Resident Four (500 GUARD_FEE)
        const existing = await tx.charge.findFirst({
          where: { userId: resident4.id, type: "GUARD_FEE", period: "2027-01" },
        });
        if (!existing) {
          await tx.charge.create({
            data: {
              condoId,
              userId: resident4.id,
              type: "GUARD_FEE",
              period: "2027-01",
              dueDate: new Date("2027-01-31T00:00:00.000Z"),
              amount: "500.00",
              status: "OPEN",
            },
          });
          chargesRecreated++;
        }

        // Recreate FT26330ABC99 (500.00 TELEBIRR)
        const existingPayment = await tx.payment.findFirst({
          where: { condoId, referenceNumber: "FT26330ABC99" },
        });
        if (!existingPayment) {
          await tx.payment.create({
            data: {
              condoId,
              userId: resident4.id,
              amount: "500.00",
              method: "TELEBIRR",
              referenceNumber: "FT26330ABC99",
              status: "PENDING",
              provider: "MANUAL",
            },
          });
          paymentsRecreated++;
        }
      }

      // 4. Audit log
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
            chargesReopened: chargesReopened.count,
            chargesRecreated,
            paymentsRecreated,
            notificationsDeleted: notifications.count,
          },
        },
      });

      // 5. Count pending payments after reset (the field React team watches for)
      const pendingCount = await tx.payment.count({
        where: { condoId, status: "PENDING" },
      });

      return {
        paymentsDeleted: payments.count,
        allocationsDeleted: allocations.count,
        ledgerDeleted: ledger.count,
        chargesReopened: chargesReopened.count,
        chargesRecreated,
        paymentsRecreated,
        notificationsDeleted: notifications.count,
        pendingPayments: pendingCount,
      };
    });

    res.status(200).json({ message: "Condo demo reset complete", ...result });
  } catch (err) {
    next(err);
  }
};