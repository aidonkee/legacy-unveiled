import type { Server } from "node:http";
import { EnvValidationError } from "@exhumator/shared";
import { createApp } from "./app";
import { supabaseJwtVerifier } from "./auth";
import { loadApiConfig, type ApiConfig } from "./config";
import { createDatabase } from "./db";
import { createLogger } from "./logger";

const SHUTDOWN_TIMEOUT_MS = 10_000;

function readConfig(): ApiConfig {
  try {
    return loadApiConfig();
  } catch (error) {
    if (error instanceof EnvValidationError) {
      process.stderr.write(`${error.message}\nСм. apps/api/.env.example\n`);
      process.exit(1);
    }
    throw error;
  }
}

const config = readConfig();
const logger = createLogger(config);
const db = createDatabase(config.DATABASE_URL);
const version = process.env.npm_package_version ?? "0.0.0";
const app = createApp({ config, logger, db, verifyToken: supabaseJwtVerifier(config.SUPABASE_URL), version });

const server: Server = app.listen(config.API_PORT, config.API_HOST, () => {
  logger.info({ host: config.API_HOST, port: config.API_PORT }, "API запущен");
});
server.on("error", (error) => {
  logger.fatal({ err: error }, "не удалось запустить API");
  process.exit(1);
});

let shuttingDown = false;
function shutdown(signal: NodeJS.Signals): void {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, "остановка API");
  const forceExit = setTimeout(() => {
    logger.error("API не остановился вовремя, принудительное завершение");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceExit.unref();

  server.close((closeError) => {
    db.close()
      .catch((dbError: unknown) => logger.error({ err: dbError }, "ошибка при закрытии пула БД"))
      .finally(() => {
        if (closeError) logger.error({ err: closeError }, "ошибка при остановке HTTP-сервера");
        process.exit(closeError ? 1 : 0);
      });
  });
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
