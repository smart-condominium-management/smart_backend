import type { Request, Response, NextFunction } from "express";
import * as promotionService from "./promotion.service";
import { PromotionStatus } from "@prisma/client";

// Anonymous public submission — no auth
export const createPublic = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await promotionService.createPromotion(req.body, ""); // empty → SYSTEM user
    res.status(201).json(result);
  } catch (err) { next(err); }
};

// Admin submission — uses req.user.id, scope = CONDO by default
export const createAdmin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const bodyWithCondo = {
      ...req.body,
      condoId: req.body.condoId ?? req.scope!.condoId,
      scope: req.body.scope ?? "CONDO",
    };
    const result = await promotionService.createPromotion(bodyWithCondo, req.user!.id);
    res.status(201).json(result);
  } catch (err) { next(err); }
};

export const listPublic = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const condoId = req.query.condoId as string | undefined;
    res.status(200).json(await promotionService.listPublicPromotions(condoId));
  } catch (err) { next(err); }
};

export const listAdmin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await promotionService.listAdminPromotions(req, req.scope!.condoId));
  } catch (err) { next(err); }
};

export const listAll = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = req.query.status as PromotionStatus | undefined;
    res.status(200).json(await promotionService.listAllPromotions(req, status));
  } catch (err) { next(err); }
};

export const review = async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await promotionService.reviewPromotion(req.user!.id, req.params.id, req.body));
  } catch (err) { next(err); }
};