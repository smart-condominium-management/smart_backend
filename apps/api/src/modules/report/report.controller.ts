import type { Request, Response, NextFunction } from "express";
import * as reportService from "./report.service";
import { ReportStatus } from "@prisma/client";

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filePath = req.file ? req.file.filename : null;
    const result = await reportService.createReport(
      req.user!.id,
      req.scope!.condoId,
      req.body,
      filePath
    );
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
};

export const listMine = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await reportService.listMyReports(req.user!.id);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const listCondo = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = req.query.status as ReportStatus | undefined;
    const category = req.query.category as string | undefined;
    const result = await reportService.listCondoReports(req.scope!.condoId, status, category);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const getById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await reportService.getReportById(req.params.id, req.scope!.condoId);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const updateStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await reportService.updateReportStatus(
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

export const assign = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await reportService.assignReport(
      req.user!.id,
      req.scope!.condoId,
      req.params.id,
      req.body.assignedToId,
      req.body.priority
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};