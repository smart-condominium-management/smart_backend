import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env";
import { errorHandler, notFoundHandler } from "./middleware/error";
import authRouter from "./modules/auth/auth.routes";
import residentRouter from "./modules/resident/resident.routes";
import { residentFinanceRouter, adminFinanceRouter } from "./modules/finance/finance.routes";
import { announcementRouter } from "./modules/announcement/announcement.routes";
import filesRouter from "./modules/files/files.routes";
import { residentReportRouter, adminReportRouter } from "./modules/report/report.routes";
import dashboardRouter from "./modules/dashboard/dashboard.routes";
import { superAdminRouter } from "./modules/super/super.routes";
import { adminPropertyRouter } from "./modules/condo/condo.routes";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
  app.use(express.json({ limit: "2mb" }));
  app.use(cookieParser());

  app.get(`${env.API_BASE_PATH}/health`, (_req, res) => {
    res.json({ status: "ok", service: "smart-condo-api", time: new Date().toISOString() });
  });

  // ---- Feature routers ----
  app.use(`${env.API_BASE_PATH}/auth`, authRouter);
  app.use(`${env.API_BASE_PATH}/admin/residents`, residentRouter);
  app.use(`${env.API_BASE_PATH}/admin`, adminFinanceRouter);
  app.use(`${env.API_BASE_PATH}/admin`, adminReportRouter);
  app.use(`${env.API_BASE_PATH}/admin`, adminPropertyRouter);
  app.use(`${env.API_BASE_PATH}/admin/dashboard`, dashboardRouter);

  app.use(env.API_BASE_PATH, residentFinanceRouter);
  app.use(env.API_BASE_PATH, residentReportRouter);

  app.use(`${env.API_BASE_PATH}/announcements`, announcementRouter);
  app.use(`${env.API_BASE_PATH}/files`, filesRouter);
  app.use(`${env.API_BASE_PATH}/super`, superAdminRouter);

  // Error handling — MUST be last
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}