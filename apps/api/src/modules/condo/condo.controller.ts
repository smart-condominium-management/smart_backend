import type { Request, Response, NextFunction } from "express";
import * as condoService from "./condo.service";

export const createCondo = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await condoService.createCondo(req.user!.id, req.body);
    res.status(201).json(result);
  } catch (err) { next(err); }
};

export const listCondos = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await condoService.getCondos();
    res.status(200).json(result);
  } catch (err) { next(err); }
};

export const createBlock = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await condoService.createBlock(req.scope!.condoId, req.body.name, req.body.floors);
    res.status(201).json(result);
  } catch (err) { next(err); }
};

export const listBlocks = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await condoService.getBlocks(req.scope!.condoId);
    res.status(200).json(result);
  } catch (err) { next(err); }
};

export const createUnit = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await condoService.createUnit(
      req.scope!.condoId,
      req.body.blockId,
      req.body.floorNo,
      req.body.unitNo
    );
    res.status(201).json(result);
  } catch (err) { next(err); }
};

export const listUnits = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const blockId = req.query.blockId as string | undefined;
    const result = await condoService.getUnits(req.scope!.condoId, blockId);
    res.status(200).json(result);
  } catch (err) { next(err); }
};
export const listResidents = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await condoService.listResidents(req.scope!.condoId, req.query.status as string)); }
  catch (err) { next(err); }
};

export const rejectResident = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await condoService.rejectResident(req.scope!.condoId, req.params.id)); }
  catch (err) { next(err); }
};
export const sendReminder = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await condoService.sendReminder(req.user!.id, req.scope!.condoId, req.params.id, req.body.message)); }
  catch (err) { next(err); }
};