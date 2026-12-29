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
import { superAnnouncementRouter } from "./modules/super/super.announcement.routes";
import { adminPropertyRouter } from "./modules/condo/condo.routes";
import roomRouter from "./modules/room/room.routes";
import lostFoundRouter from "./modules/lostfound/lostfound.routes";
import { publicPromotionRouter, adminPromotionRouter, superPromotionRouter } from "./modules/promotion/promotion.routes";
import { iddirRouter, adminIddirRouter } from "./modules/iddir/iddir.routes";
import { equbRouter, adminEqubRouter } from "./modules/equb/equb.routes";
import { chatRouter } from "./modules/chat/chat.routes";
import { notificationRouter } from "./modules/notification/notification.routes";
import { publicCondoRouter } from "./modules/condo/condo.routes";

function getCorsOrigin(): cors.CorsOptions["origin"] {
  const raw = env.CORS_ORIGIN.trim();
  if (raw === "*") return true;
  const allowed = raw.split(",").map((s) => s.trim()).filter(Boolean);
  return (origin, callback) => {
    if (!origin) return callback(null, true);
    if (allowed.includes(origin)) return callback(null, true);
    callback(null, false);
  };
}

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: getCorsOrigin(), credentials: true }));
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
  app.use(`${env.API_BASE_PATH}/admin/equbs`, adminEqubRouter);
  app.use(`${env.API_BASE_PATH}/admin/iddirs`, adminIddirRouter);
  app.use(`${env.API_BASE_PATH}/admin/promotions`, adminPromotionRouter);

  app.use(env.API_BASE_PATH, residentFinanceRouter);
  app.use(env.API_BASE_PATH, residentReportRouter);

  app.use(`${env.API_BASE_PATH}/announcements`, announcementRouter);
  app.use(`${env.API_BASE_PATH}/files`, filesRouter);
  app.use(`${env.API_BASE_PATH}/equbs`, equbRouter);
  app.use(`${env.API_BASE_PATH}/iddirs`, iddirRouter);
  app.use(`${env.API_BASE_PATH}/rooms`, roomRouter);
  app.use(`${env.API_BASE_PATH}/lost-found`, lostFoundRouter);
  app.use(`${env.API_BASE_PATH}/public/promotions`, publicPromotionRouter);

  // Super Admin
  app.use(`${env.API_BASE_PATH}/super`, superAdminRouter);
  app.use(`${env.API_BASE_PATH}/super/announcements`, superAnnouncementRouter);
  app.use(`${env.API_BASE_PATH}/super/promotions`, superPromotionRouter);

  app.use(`${env.API_BASE_PATH}/chat`, chatRouter);
app.use(`${env.API_BASE_PATH}/notifications`, notificationRouter);
app.use(env.API_BASE_PATH, publicCondoRouter);

  // Error handling — MUST be last
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}