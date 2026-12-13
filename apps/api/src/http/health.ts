import { Router } from "express";
import type { HealthResponse } from "@exhumator/shared";
import type { Database } from "../db";

const DB_PING_TIMEOUT_MS = 2_000;

export function healthRouter(db: Pick<Database, "ping">, version: string): Router {
  const router = Router();

  router.get("/health", async (req, res) => {
    const started = performance.now();
    let database: HealthResponse["checks"]["database"];
    try {
      await db.ping(DB_PING_TIMEOUT_MS);
      database = { status: "ok", latencyMs: Math.round(performance.now() - started) };
    } catch (error) {
      req.log.error({ err: error }, "база данных недоступна");
      database = { status: "error", message: "База данных недоступна" };
    }
    const body: HealthResponse = {
      status: database.status === "ok" ? "ok" : "degraded",
      checks: { database },
      version,
    };
    res.status(body.status === "ok" ? 200 : 503).json(body);
  });

  return router;
}
