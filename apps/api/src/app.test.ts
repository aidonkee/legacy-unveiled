import { pino } from "pino";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { apiErrorSchema, healthResponseSchema } from "@exhumator/shared";
import { AppError } from "@exhumator/shared";
import { createApp, type AppDependencies } from "./app";

const ALLOWED_ORIGIN = "https://app.example.com";

function makeApp(overrides: Partial<AppDependencies> = {}, configOverrides: Partial<AppDependencies["config"]> = {}) {
  return createApp({
    config: {
      CORS_ORIGINS: [ALLOWED_ORIGIN],
      API_RATE_LIMIT_PER_MINUTE: 100,
      API_BODY_LIMIT: "1kb",
      API_TRUST_PROXY_HOPS: 0,
      ...configOverrides,
    },
    logger: pino({ level: "silent" }),
    db: {
      ping: async () => undefined,
      withUser: async () => {
        throw new Error("в этих тестах база пользователя не используется");
      },
    },
    verifyToken: async () => {
      throw new AppError("unauthorized", "Недействительный токен");
    },
    version: "1.2.3",
    ...overrides,
  });
}

describe("GET /api/health", () => {
  it("200 и status=ok, когда база отвечает", async () => {
    const res = await request(makeApp()).get("/api/health");
    expect(res.status).toBe(200);
    const body = healthResponseSchema.parse(res.body);
    expect(body.status).toBe("ok");
    expect(body.checks.database.status).toBe("ok");
    expect(body.version).toBe("1.2.3");
  });

  it("503 и status=degraded, когда база недоступна", async () => {
    const app = makeApp({
      db: {
        ping: async () => {
          throw new Error("connection refused");
        },
        withUser: async () => {
          throw new Error("не используется");
        },
      },
    });
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(503);
    const body = healthResponseSchema.parse(res.body);
    expect(body.status).toBe("degraded");
    expect(body.checks.database).toEqual({ status: "error", message: "База данных недоступна" });
  });
});

describe("обработка ошибок", () => {
  it("неизвестный маршрут: 404 с кодом not_found и request id", async () => {
    const res = await request(makeApp()).get("/api/nope");
    expect(res.status).toBe(404);
    const body = apiErrorSchema.parse(res.body);
    expect(body.error.code).toBe("not_found");
    expect(body.error.requestId).toBe(res.headers["x-request-id"]);
  });

  it("битый JSON: 400 bad_request", async () => {
    const res = await request(makeApp()).post("/api/health").set("content-type", "application/json").send("{oops");
    expect(res.status).toBe(400);
    expect(apiErrorSchema.parse(res.body).error.code).toBe("bad_request");
  });

  it("тело больше лимита: 413 payload_too_large", async () => {
    const res = await request(makeApp())
      .post("/api/health")
      .set("content-type", "application/json")
      .send(JSON.stringify({ data: "x".repeat(2048) }));
    expect(res.status).toBe(413);
    expect(apiErrorSchema.parse(res.body).error.code).toBe("payload_too_large");
  });
});

describe("request id", () => {
  it("принимает корректный x-request-id от клиента", async () => {
    const res = await request(makeApp()).get("/api/health").set("x-request-id", "client-req-12345");
    expect(res.headers["x-request-id"]).toBe("client-req-12345");
  });

  it("заменяет некорректный x-request-id на сгенерированный", async () => {
    const res = await request(makeApp()).get("/api/health").set("x-request-id", "bad id <script>");
    expect(res.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);
  });
});

describe("CORS", () => {
  it("разрешённый origin получает Access-Control-Allow-Origin", async () => {
    const res = await request(makeApp()).get("/api/health").set("origin", ALLOWED_ORIGIN);
    expect(res.headers["access-control-allow-origin"]).toBe(ALLOWED_ORIGIN);
  });

  it("чужой origin не получает заголовков CORS", async () => {
    const res = await request(makeApp()).get("/api/health").set("origin", "https://evil.example.com");
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
  });
});

describe("защитные заголовки и лимиты", () => {
  it("helmet выставляет заголовки и скрывает x-powered-by", async () => {
    const res = await request(makeApp()).get("/api/health");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });

  it("превышение лимита запросов: 429 rate_limited", async () => {
    const app = makeApp({}, { API_RATE_LIMIT_PER_MINUTE: 2 });
    await request(app).get("/api/health");
    await request(app).get("/api/health");
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(429);
    expect(apiErrorSchema.parse(res.body).error.code).toBe("rate_limited");
  });
});

describe("GET /api/me без валидного токена", () => {
  it("без заголовка Authorization: 401 unauthorized", async () => {
    const res = await request(makeApp()).get("/api/me");
    expect(res.status).toBe(401);
    expect(apiErrorSchema.parse(res.body).error.code).toBe("unauthorized");
  });

  it("заголовок не в формате Bearer JWT: 401", async () => {
    const res = await request(makeApp()).get("/api/me").set("authorization", "Basic abc");
    expect(res.status).toBe(401);
  });

  it("токен отклонён проверкой: 401 и сообщение проверки", async () => {
    const res = await request(makeApp()).get("/api/me").set("authorization", "Bearer aaa.bbb.ccc");
    expect(res.status).toBe(401);
    expect(apiErrorSchema.parse(res.body).error.message).toBe("Недействительный токен");
  });
});
