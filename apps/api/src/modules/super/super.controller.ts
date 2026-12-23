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

// Per-condo drilldowns
export const listCondoResidents = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await superService.listCondoResidents(req, req.params.id, req.query.status as string | undefined)); }
  catch (err) { next(err); }
};

export const listCondoEqubs = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await superService.listCondoEqubs(req, req.params.id, req.query.status as string | undefined)); }
  catch (err) { next(err); }
};

export const listCondoIddirs = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await superService.listCondoIddirs(req, req.params.id)); }
  catch (err) { next(err); }
};

export const listCondoRooms = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await superService.listCondoRooms(req, req.params.id, req.query.status as string | undefined)); }
  catch (err) { next(err); }
};

export const listCondoLostFound = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await superService.listCondoLostFound(req, req.params.id, req.query.status as string | undefined)); }
  catch (err) { next(err); }
};

export const listCondoReports = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await superService.listCondoReports(req, req.params.id, req.query.status as string | undefined, req.query.category as string | undefined)); }
  catch (err) { next(err); }
};

export const listCondoPayments = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await superService.listCondoPayments(req, req.params.id, req.query.status as string | undefined)); }
  catch (err) { next(err); }
};

// Promotions
export const listPromotions = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await superService.listPromotions(req, req.query.status as PromotionStatus | undefined)); }
  catch (err) { next(err); }
};

export const markPaid = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await superService.markPromotionPaid(req.params.id)); }
  catch (err) { next(err); }
};

// Payments platform-wide
export const listPayments = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await superService.listAllPayments(req, req.query.status as PaymentStatus | undefined)); }
  catch (err) { next(err); }
};

// Stats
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
export const resetUserPassword = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await superService.resetAnyUserPassword(req.user!.id, req.params.id)); }
  catch (err) { next(err); }
};