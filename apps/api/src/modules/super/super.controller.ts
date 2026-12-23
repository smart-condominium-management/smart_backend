import type { Request, Response, NextFunction } from "express";
import * as superService from "./super.service";
import { PromotionStatus, PaymentStatus } from "@prisma/client";

export const createCondo = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(201).json(await superService.createCondo(req.user!.id, req.body)); }
  catch (err) { next(err); }
};

export const listCondos = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await superService.listCondos(req)); }
  catch (err) { next(err); }
};

export const getCondo = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await superService.getCondo(req.params.id)); }
  catch (err) { next(err); }
};

export const getSummary = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await superService.getCondoSummary(req.params.id)); }
  catch (err) { next(err); }
};

export const assignAdmin = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await superService.assignCondoAdmin(req.params.id, req.body.phoneNumber, req.body.fullName)); }
  catch (err) { next(err); }
};

export const listPromotions = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await superService.listPromotions(req, req.query.status as PromotionStatus | undefined)); }
  catch (err) { next(err); }
};

export const markPaid = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await superService.markPromotionPaid(req.params.id)); }
  catch (err) { next(err); }
};

export const listPayments = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await superService.listAllPayments(req, req.query.status as PaymentStatus | undefined)); }
  catch (err) { next(err); }
};

export const revenue = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await superService.getRevenue()); }
  catch (err) { next(err); }
};

export const dashboard = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await superService.getDashboard()); }
  catch (err) { next(err); }
};

export const auditLog = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await superService.getAuditLog(req)); }
  catch (err) { next(err); }
};