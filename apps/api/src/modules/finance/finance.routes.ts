import { Router } from "express";
import * as financeController from "./finance.controller";
import { validate } from "../../middleware/validate";
import { requireAuth, requireRoles, tenantScope, requireClientApp } from "../../middleware/auth";
import { CreatePaymentBodySchema, RejectPaymentBodySchema } from "@smart-condo/contracts";

// ---------------------------------------------------------------- Resident Routes
export const residentFinanceRouter = Router();

// Apply middleware per-route to avoid leaking into the admin router
const residentAuth = [requireAuth, requireRoles("RESIDENT"), requireClientApp("flutter-resident"), tenantScope];

residentFinanceRouter.get("/residents/me/balance", ...residentAuth, financeController.getBalance);
residentFinanceRouter.get("/payments/me", ...residentAuth, financeController.getMyPayments);
residentFinanceRouter.post("/payments", ...residentAuth, validate(CreatePaymentBodySchema), financeController.createPayment);

// ---------------------------------------------------------------- Admin Routes
export const adminFinanceRouter = Router();

const adminAuth = [requireAuth, requireRoles("CONDO_ADMIN", "SUPER_ADMIN"), requireClientApp("react-web"), tenantScope];

adminFinanceRouter.get("/payments", ...adminAuth, financeController.getCondoPayments);
adminFinanceRouter.post("/payments/:id/approve", ...adminAuth, financeController.approvePayment);
adminFinanceRouter.post("/payments/:id/reject", ...adminAuth, validate(RejectPaymentBodySchema), financeController.rejectPayment);
adminFinanceRouter.post("/payments/cash", ...adminAuth, financeController.recordCashPayment);