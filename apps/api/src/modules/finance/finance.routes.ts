import { Router } from "express";
import * as financeController from "./finance.controller";
import { validate } from "../../middleware/validate";
import { requireAuth, requireRoles, tenantScope, requireClientApp } from "../../middleware/auth";
import { CreatePaymentBodySchema, RejectPaymentBodySchema } from "@smart-condo/contracts";

// ---------------------------------------------------------------- Resident Routes
export const residentFinanceRouter = Router();

residentFinanceRouter.use(requireAuth, requireRoles("RESIDENT"), requireClientApp("flutter-resident"), tenantScope);

residentFinanceRouter.get("/residents/me/balance", financeController.getBalance);
residentFinanceRouter.get("/payments/me", financeController.getMyPayments);
residentFinanceRouter.post("/payments", validate(CreatePaymentBodySchema), financeController.createPayment);

// ---------------------------------------------------------------- Admin Routes
export const adminFinanceRouter = Router();

adminFinanceRouter.use(requireAuth, requireRoles("CONDO_ADMIN", "SUPER_ADMIN"), requireClientApp("react-web"), tenantScope);

adminFinanceRouter.get("/payments", financeController.getCondoPayments);
adminFinanceRouter.post("/payments/:id/approve", financeController.approvePayment);
adminFinanceRouter.post("/payments/:id/reject", validate(RejectPaymentBodySchema), financeController.rejectPayment);