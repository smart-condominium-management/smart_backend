import type { Request, Response, NextFunction } from "express";
import * as chatService from "./chat.service";
import { getPresence } from "../../lib/socket";

export const send = async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(201).json(
      await chatService.sendMessage(req.user!.id, req.scope!.condoId, req.body)
    );
  } catch (err) { next(err); }
};

export const list = async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(await chatService.listMessages(req, req.scope!.condoId));
  } catch (err) { next(err); }
};

export const deleteOne = async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json(
      await chatService.deleteMessage(req.user!.id, req.scope!.condoId, req.params.id)
    );
  } catch (err) { next(err); }
};
export const online = async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.status(200).json({ userIds: getPresence(req.scope!.condoId) });
  } catch (err) { next(err); }
};