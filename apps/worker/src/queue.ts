import { PgBoss } from "pg-boss";
import type { Logger } from "pino";

/** Схема Postgres, в которой pg-boss хранит свои таблицы. */
export const QUEUE_SCHEMA = "pgboss";

export function createQueue(connectionString: string, logger: Logger): PgBoss {
  const boss = new PgBoss({
    connectionString,
    schema: QUEUE_SCHEMA,
    application_name: "exhumator-worker",
  });
  boss.on("error", (error) => logger.error({ err: error }, "ошибка очереди задач"));
  return boss;
}
