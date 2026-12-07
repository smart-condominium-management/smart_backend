import type { Request, Response, NextFunction } from "express";
import * as promotionService from "./promotion.service";
import { PromotionStatus } from "@prisma/client";

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(201).json(await promotionService.createPromotion(req.body)); }
  catch (err) { next(err); }
};

export const listPublic = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const condoId = req.query.condoId as string | undefined;
    res.status(200).json(await promotionService.listPublicPromotions(condoId));
  } catch (err) { next(err); }
};

export const listAll = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = req.query.status as PromotionStatus | undefined;
    res.status(200).json(await promotionService.listAllPromotions(status));
  } catch (err) { next(err); }
};

export const review = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await promotionService.reviewPromotion(req.user!.id, req.params.id, req.body)); }
  catch (err) { next(err); }
};