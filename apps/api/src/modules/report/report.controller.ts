import type { Request, Response, NextFunction } from "express";
import * as reportService from "./report.service";
import { ReportStatus } from "@prisma/client";

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(201).json(await reportService.createReport(req.user!.id, req.scope!.condoId, req.body, req.file ? req.file.filename : null)); } catch (err) { next(err); }
};
export const listMine = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await reportService.listMyReports(req, req.user!.id)); } catch (err) { next(err); }
};
export const listCondo = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await reportService.listCondoReports(req, req.scope!.condoId, req.query.status as ReportStatus | undefined, req.query.category as string | undefined)); } catch (err) { next(err); }
};
export const getById = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await reportService.getReportById(req.params.id, req.scope!.condoId)); } catch (err) { next(err); }
};
export const updateStatus = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await reportService.updateReportStatus(req.user!.id, req.scope!.condoId, req.params.id, req.body)); } catch (err) { next(err); }
};
export const assign = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await reportService.assignReport(req.user!.id, req.scope!.condoId, req.params.id, req.body.assignedToId, req.body.priority)); } catch (err) { next(err); }
};