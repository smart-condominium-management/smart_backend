import type { Request, Response, NextFunction } from "express";
import * as announcementService from "./announcement.service";

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await announcementService.createAnnouncement(
      req.user!.id,
      req.scope!.condoId,
      req.body
    );
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
};

export const list = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Read Accept-Language header, default to 'AM' if not provided
    const requestedLang = (req.headers["accept-language"] as string)?.toUpperCase() || "AM";
    
    // Validate that it's a supported language
    const lang = ["AM", "OM", "EN"].includes(requestedLang) ? requestedLang : "AM";

    const result = await announcementService.listAnnouncements(
      req.scope!.condoId,
      lang
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};
export const preview = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await announcementService.previewAnnouncement(req.body)); }
  catch (err) { next(err); }
};
export const getReadStats = async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await announcementService.getReadStats(req.params.id, req.scope!.condoId));
  } catch (err) { next(err); }
};