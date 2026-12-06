import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env";
import { errorHandler, notFoundHandler } from "./middleware/error";

export function createApp() {
  const app = express();

  // Security & parsing
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
  app.use(express.json({ limit: "2mb" }));
  app.use(cookieParser());

  // Health check
  app.get(`${env.API_BASE_PATH}/health`, (_req, res) => {
    res.json({
      status: "ok",
      service: "smart-condo-api",
      time: new Date().toISOString(),
    });
  });

  // ---- Feature routers mount here as we build them (STEP 2.6+) ----
  // app.use(`${env.API_BASE_PATH}/auth`, authRouter);

  // Error handling — MUST be the last two middlewares
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}