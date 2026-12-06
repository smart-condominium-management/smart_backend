import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
  app.use(express.json({ limit: "2mb" }));
  app.use(cookieParser());

  app.get(`${env.API_BASE_PATH}/health`, (_req, res) => {
    res.json({ status: "ok", service: "smart-condo-api", time: new Date().toISOString() });
  });

  // Feature routers mount here as we build them (STEP N)
  // app.use(`${env.API_BASE_PATH}/auth`, authRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: { code: "NOT_FOUND", message: "Route not found" } });
  });

  return app;
}