import { describe, expect, it } from "vitest";
import { EnvValidationError } from "@exhumator/shared";
import { loadWorkerConfig } from "./config";

describe("loadWorkerConfig", () => {
  it("принимает корректную конфигурацию", () => {
    const config = loadWorkerConfig({ DATABASE_URL: "postgres://u:p@localhost:5432/db" });
    expect(config.WORKER_SHUTDOWN_TIMEOUT_MS).toBe(30_000);
  });

  it("падает без DATABASE_URL", () => {
    expect(() => loadWorkerConfig({})).toThrow(EnvValidationError);
  });

  it("отклоняет слишком маленький таймаут остановки", () => {
    expect(() =>
      loadWorkerConfig({ DATABASE_URL: "postgres://u:p@localhost:5432/db", WORKER_SHUTDOWN_TIMEOUT_MS: "10" }),
    ).toThrow(EnvValidationError);
  });
});
