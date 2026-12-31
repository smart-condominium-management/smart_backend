import type { Request, Response, NextFunction } from "express";
import * as promotionService from "./promotion.service";
import { PromotionStatus } from "@prisma/client";

export const createPublic = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await promotionService.createPromotion(req.body, "");
    res.status(201).json(result);
  } catch (err) { next(err); }
};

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
    const langRaw = (req.headers["accept-language"] as string)?.toUpperCase() || "EN";
    const lang = ["AM", "OM", "EN"].includes(langRaw) ? (langRaw as "AM" | "OM" | "EN") : "EN";
    res.status(200).json(await promotionService.listPublicPromotions(condoId, lang));
  } catch (err) { next(err); }
};

export const listAdmin = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await promotionService.listAdminPromotions(req, req.scope!.condoId)); }
  catch (err) { next(err); }
};

export const listAll = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = req.query.status as PromotionStatus | undefined;
    res.status(200).json(await promotionService.listAllPromotions(req, status));
  } catch (err) { next(err); }
};

export const review = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await promotionService.reviewPromotion(req.user!.id, req.params.id, req.body)); }
  catch (err) { next(err); }
};