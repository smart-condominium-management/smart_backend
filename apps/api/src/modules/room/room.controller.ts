import type { Request, Response, NextFunction } from "express";
import * as roomService from "./room.service";
import { RoomListingStatus } from "@prisma/client";

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(201).json(await roomService.createRoom(req.user!.id, req.scope!.condoId, req.body)); }
  catch (err) { next(err); }
};

export const list = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = req.query.status as RoomListingStatus | undefined;
    res.status(200).json(await roomService.listRooms(req.scope!.condoId, status));
  } catch (err) { next(err); }
};

export const updateStatus = async (req: Request, res: Response, next: NextFunction) => {
  try { res.status(200).json(await roomService.updateRoomStatus(req.user!.id, req.scope!.condoId, req.params.id, req.body.status)); }
  catch (err) { next(err); }
};