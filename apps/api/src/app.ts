import { randomUUID } from "node:crypto";
import cors from "cors";
import express, { type Express } from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import type { Logger } from "pino";
import { pinoHttp } from "pino-http";
import { AppError } from "@exhumator/shared";
import type { ApiConfig } from "./config";
import type { Database } from "./db";
import { errorHandler, notFoundHandler } from "./http/errors";
import { healthRouter } from "./http/health";
import { meRouter } from "./http/me";
import type { JwtVerifier } from "./auth";

export interface AppDependencies {
  config: Pick<ApiConfig, "CORS_ORIGINS" | "API_RATE_LIMIT_PER_MINUTE" | "API_BODY_LIMIT" | "API_TRUST_PROXY_HOPS">;
  logger: Logger;
  db: Pick<Database, "ping" | "withUser">;
  verifyToken: JwtVerifier;
  version: string;
}

const REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{8,128}$/;

export function createApp({ config, logger, db, verifyToken, version }: AppDependencies): Express {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", config.API_TRUST_PROXY_HOPS);

  app.use(
    pinoHttp({
      logger,
      genReqId(req, res) {
        const incoming = req.headers["x-request-id"];
        const id = typeof incoming === "string" && REQUEST_ID_PATTERN.test(incoming) ? incoming : randomUUID();
        res.setHeader("x-request-id", id);
        return id;
      },
    }),
  );
  app.use(helmet());

  const allowedOrigins = new Set(config.CORS_ORIGINS);
  app.use(
    cors({
      origin(origin, callback) {
        // Запросы без Origin (curl, сервер-сервер) CORS не касаются.
        callback(null, origin === undefined || allowedOrigins.has(origin));
      },
      credentials: true,
      exposedHeaders: ["x-request-id"],
      maxAge: 600,
    }),
  );

  app.use(
    rateLimit({
      windowMs: 60_000,
      limit: config.API_RATE_LIMIT_PER_MINUTE,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      handler(_req, _res, next) {
        next(new AppError("rate_limited", "Слишком много запросов, повторите позже"));
      },
    }),
  );
  app.use(express.json({ limit: config.API_BODY_LIMIT }));

  app.use("/api", healthRouter(db, version));
  app.use("/api", meRouter(db, verifyToken));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
