import type { Request, Response, NextFunction } from "express";
import * as condoService from "./condo.service";

export const createCondo = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(201).json(await condoService.createCondo(req.user!.id, req.body)); } catch (err) { next(err); }
};
export const listCondos = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await condoService.getCondos()); } catch (err) { next(err); }
};
export const createBlock = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(201).json(await condoService.createBlock(req.scope!.condoId, req.body.name, req.body.floors)); } catch (err) { next(err); }
};
export const listBlocks = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await condoService.getBlocks(req, req.scope!.condoId)); } catch (err) { next(err); }
};
export const createUnit = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(201).json(await condoService.createUnit(req.scope!.condoId, req.body.blockId, req.body.floorNo, req.body.unitNo)); } catch (err) { next(err); }
};
export const listUnits = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await condoService.getUnits(req, req.scope!.condoId, req.query.blockId as string | undefined)); } catch (err) { next(err); }
};
export const listResidents = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await condoService.listResidents(req, req.scope!.condoId, req.query.status as string)); } catch (err) { next(err); }
};
export const rejectResident = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await condoService.rejectResident(req.scope!.condoId, req.params.id)); } catch (err) { next(err); }
};
export const suspendResident = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await condoService.suspendResident(req.scope!.condoId, req.params.id)); } catch (err) { next(err); }
};
export const sendReminder = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await condoService.sendReminder(req.user!.id, req.scope!.condoId, req.params.id, req.body.message)); } catch (err) { next(err); }
};
export const resetResidentPassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await condoService.resetResidentPassword(req.user!.id, req.scope!.condoId, req.params.id));
  } catch (err) { next(err); }
};
export const getPublicCondoUnits = async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await condoService.getPublicCondoUnits(req.params.code));
  } catch (err) { next(err); }
};