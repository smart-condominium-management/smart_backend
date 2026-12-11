import type { Request, Response, NextFunction } from "express";
import * as dashboardService from "./dashboard.service";

export const getAdminDashboard = async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await dashboardService.getAdminDashboard(req.scope!.condoId));
  } catch (err) { next(err); }
};