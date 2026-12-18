import type { Request, Response, NextFunction } from "express";
import * as iddirService from "./iddir.service";

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(201).json(await iddirService.createIddir(req.user!.id, req.scope!.condoId, req.body)); }
  catch (err) { next(err); }
};

export const list = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await iddirService.listIddirs(req.scope!.condoId)); }
  catch (err) { next(err); }
};

export const join = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(201).json(await iddirService.requestJoin(req.params.id, req.user!.id, req.scope!.condoId)); }
  catch (err) { next(err); }
};

export const approveMember = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await iddirService.approveJoin(req.user!.id, req.params.id, req.params.memberId, req.scope!.condoId)); }
  catch (err) { next(err); }
};

export const generateDues = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await iddirService.generateDues(req.user!.id, req.params.id, req.scope!.condoId, req.body.period)); }
  catch (err) { next(err); }
};

export const createClaim = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(201).json(await iddirService.createClaim(req.params.id, req.user!.id, req.scope!.condoId, req.body)); }
  catch (err) { next(err); }
};

export const listClaims = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await iddirService.listClaims(req, req.params.id, req.scope!.condoId)); }
  catch (err) { next(err); }
};

export const approveClaim = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await iddirService.approveClaim(req.user!.id, req.params.id, req.params.claimId, req.scope!.condoId, req.body)); }
  catch (err) { next(err); }
};

export const listJoinRequests = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await iddirService.listJoinRequests(req, req.params.id, req.scope!.condoId)); }
  catch (err) { next(err); }
};