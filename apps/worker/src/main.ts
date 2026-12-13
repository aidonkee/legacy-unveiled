import { pino } from "pino";
import { EnvValidationError } from "@exhumator/shared";
import { loadWorkerConfig, type WorkerConfig } from "./config";
import { createQueue } from "./queue";

function readConfig(): WorkerConfig {
  try {
    return loadWorkerConfig();
  } catch (error) {
    if (error instanceof EnvValidationError) {
      process.stderr.write(`${error.message}\nСм. apps/worker/.env.example\n`);
      process.exit(1);
    }
    throw error;
  }
}

const config = readConfig();
const logger = pino({
  level: config.LOG_LEVEL,
  ...(config.NODE_ENV === "development"
    ? { transport: { target: "pino-pretty", options: { colorize: true, translateTime: "SYS:HH:MM:ss" } } }
    : {}),
});
const boss = createQueue(config.DATABASE_URL, logger);

try {
  await boss.start();
  logger.info("воркер запущен, очередь задач подключена");
} catch (error) {
  logger.fatal({ err: error }, "не удалось подключить очередь задач");
  process.exit(1);
}

let shuttingDown = false;
async function shutdown(signal: NodeJS.Signals): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, "остановка воркера: ждём завершения текущих задач");
  try {
    await boss.stop({ graceful: true, timeout: config.WORKER_SHUTDOWN_TIMEOUT_MS, close: true });
    logger.info("воркер остановлен");
    process.exit(0);
  } catch (error) {
    logger.error({ err: error }, "ошибка при остановке воркера");
    process.exit(1);
  }
}
process.on("SIGTERM", (signal) => void shutdown(signal));
process.on("SIGINT", (signal) => void shutdown(signal));
