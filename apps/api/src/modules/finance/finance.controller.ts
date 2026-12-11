import type { Request, Response, NextFunction } from "express";
import * as financeService from "./finance.service";
import { PaymentStatus } from "@prisma/client";

// ---------------------------------------------------------------- resident

export const getBalance = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await financeService.getResidentBalance(req.user!.id, req.scope!.condoId);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const createPayment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Read Idempotency-Key from header per §5.1
    const idempotencyKey = req.headers["idempotency-key"] as string | undefined;
    
    const result = await financeService.createPayment(
      req.user!.id,
      req.scope!.condoId,
      idempotencyKey,
      req.body
    );
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
};

export const getMyPayments = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = req.query.status as PaymentStatus | undefined;
    const result = await financeService.getMyPayments(req.user!.id, status);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------- admin

export const getCondoPayments = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = (req.query.status as PaymentStatus) || PaymentStatus.PENDING;
    const result = await financeService.getCondoPayments(req.scope!.condoId, status);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const approvePayment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await financeService.approvePayment(
      req.user!.id,
      req.scope!.condoId,
      req.params.id
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const rejectPayment = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await financeService.rejectPayment(
      req.user!.id,
      req.scope!.condoId,
      req.params.id,
      req.body
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};
export const recordCashPayment = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(201).json(await financeService.recordCashPayment(req.user!.id, req.scope!.condoId, req.body)); }
  catch (err) { next(err); }
};