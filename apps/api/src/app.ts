import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env";
import { errorHandler, notFoundHandler } from "./middleware/error";
import authRouter from "./modules/auth/auth.routes";
import residentRouter from "./modules/resident/resident.routes";
import { residentFinanceRouter, adminFinanceRouter } from "./modules/finance/finance.routes";

export function createApp() {
  const app = express();

  // Security & parsing
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
  app.use(express.json({ limit: "2mb" }));
  app.use(cookieParser());

  // Health check
  app.get(`${env.API_BASE_PATH}/health`, (_req, res) => {
    res.json({ status: "ok", service: "smart-condo-api", time: new Date().toISOString() });
  });

  // ---- Feature routers ----
  app.use(`${env.API_BASE_PATH}/auth`, authRouter);
  app.use(`${env.API_BASE_PATH}/admin/residents`, residentRouter);
  
  // Finance routes (mounted at root because they have distinct sub-paths per §9.2)
  app.use(env.API_BASE_PATH, residentFinanceRouter);
  app.use(`${env.API_BASE_PATH}/admin`, adminFinanceRouter);

  // Error handling
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}