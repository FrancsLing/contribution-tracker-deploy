import { existsSync, mkdirSync } from "node:fs";
import express from "express";
import { config } from "./config/env.js";
import { optionalAuth } from "./middlewares/authMiddleware.js";
import { corsMiddleware } from "./middlewares/corsMiddleware.js";
import { apiNotFoundHandler, globalErrorHandler } from "./middlewares/errorMiddleware.js";
import apiRouter from "./routes/index.js";

export function createApp() {
  const app = express();

  mkdirSync(config.RECEIPTS_DIR, { recursive: true });

  app.use(corsMiddleware);
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.use("/uploads", express.static(config.UPLOADS_DIR));
  app.use("/api", optionalAuth, apiRouter);
  app.use("/api", apiNotFoundHandler);

  if (existsSync(config.FRONTEND_DIR)) {
    app.use(express.static(config.FRONTEND_DIR));
  }

  app.use(globalErrorHandler);

  return app;
}
