import type { Request, Response, NextFunction } from "express";
import * as authService from "./auth.service";
import { AppError } from "../../lib/AppError";
import { ErrorCode } from "@smart-condo/contracts";

// ---------------------------------------------------------------- register
export const register = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await authService.registerUser(req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------- login
export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Extract client app from header (§6)
    const clientApp = req.headers["x-client-app"] as "flutter-resident" | "react-web" | undefined;
    if (clientApp !== "flutter-resident" && clientApp !== "react-web") {
      throw new AppError(
        ErrorCode.ROLE_NOT_ALLOWED,
        400,
        "X-Client-App header is required and must be 'flutter-resident' or 'react-web'"
      );
    }

    const result = await authService.loginUser(req.body, clientApp);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------- refresh
export const refresh = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await authService.refreshTokens(req.body.refreshToken);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------- logout
export const logout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await authService.logoutUser(req.body.refreshToken);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------- me
export const me = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // requireAuth guarantees req.user exists
    const result = await authService.getMe(req.user!.id);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------- change password
export const changePassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await authService.changePassword(req.user!.id, req.body);
    res.status(200).json({ message: "Password changed successfully" });
  } catch (err) {
    next(err);
  }
};

// ---------------------------------------------------------------- verify resident
export const verifyResident = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // requireAuth + requireRoles("CONDO_ADMIN") + tenantScope guarantee these exist
    const adminId = req.user!.id;
    const adminCondoId = req.scope!.condoId;
    const residentId = req.params.id;

    const result = await authService.verifyResident(adminId, adminCondoId, residentId, req.body);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};