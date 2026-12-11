import type { Request, Response, NextFunction } from "express";
import * as financeService from "./finance.service";
import { PaymentStatus } from "@prisma/client";

export const getBalance = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await financeService.getResidentBalance(req.user!.id, req.scope!.condoId)); } catch (err) { next(err); }
};
export const createPayment = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(201).json(await financeService.createPayment(req.user!.id, req.scope!.condoId, req.headers["idempotency-key"] as string | undefined, req.body)); } catch (err) { next(err); }
};
export const getMyPayments = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await financeService.getMyPayments(req, req.user!.id, req.query.status as PaymentStatus | undefined)); } catch (err) { next(err); }
};
export const getCondoPayments = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await financeService.getCondoPayments(req, req.scope!.condoId, (req.query.status as PaymentStatus) || PaymentStatus.PENDING)); } catch (err) { next(err); }
};
export const approvePayment = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await financeService.approvePayment(req.user!.id, req.scope!.condoId, req.params.id)); } catch (err) { next(err); }
};
export const rejectPayment = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await financeService.rejectPayment(req.user!.id, req.scope!.condoId, req.params.id, req.body)); } catch (err) { next(err); }
};
export const recordCashPayment = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(201).json(await financeService.recordCashPayment(req.user!.id, req.scope!.condoId, req.body)); } catch (err) { next(err); }
};