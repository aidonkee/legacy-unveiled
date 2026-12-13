import { describe, expect, it } from "vitest";
import { EnvValidationError } from "@exhumator/shared";
import { loadApiConfig } from "./config";

const VALID = {
  DATABASE_URL: "postgresql://postgres:postgres@127.0.0.1:54322/postgres",
  CORS_ORIGINS: "http://127.0.0.1:8080, https://app.example.com",
  SUPABASE_URL: "http://127.0.0.1:54321",
};

describe("loadApiConfig", () => {
  it("принимает корректную конфигурацию и подставляет значения по умолчанию", () => {
    const config = loadApiConfig(VALID);
    expect(config.CORS_ORIGINS).toEqual(["http://127.0.0.1:8080", "https://app.example.com"]);
    expect(config.API_PORT).toBe(3001);
    expect(config.NODE_ENV).toBe("development");
  });

  it("падает со списком всех проблем, если обязательных переменных нет", () => {
    try {
      loadApiConfig({});
      expect.unreachable("ожидалась ошибка конфигурации");
    } catch (error) {
      expect(error).toBeInstanceOf(EnvValidationError);
      const names = (error as EnvValidationError).issues.map((issue) => issue.split(":")[0]);
      expect(names).toEqual(expect.arrayContaining(["DATABASE_URL", "CORS_ORIGINS", "SUPABASE_URL"]));
    }
  });

  it("отклоняет DATABASE_URL не для Postgres", () => {
    expect(() => loadApiConfig({ ...VALID, DATABASE_URL: "mysql://root@localhost/db" })).toThrow(EnvValidationError);
  });

  it("отклоняет origin с путём", () => {
    expect(() => loadApiConfig({ ...VALID, CORS_ORIGINS: "https://app.example.com/" })).toThrow(/origin/);
  });

  it("отклоняет пустой список origin", () => {
    expect(() => loadApiConfig({ ...VALID, CORS_ORIGINS: " , " })).toThrow(EnvValidationError);
  });

  it("отклоняет некорректный порт", () => {
    expect(() => loadApiConfig({ ...VALID, API_PORT: "70000" })).toThrow(EnvValidationError);
  });
});
