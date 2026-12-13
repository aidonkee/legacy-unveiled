import { pino } from "pino";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { meResponseSchema } from "@exhumator/shared";
import { createUser, deleteUser, signIn, env, type TestUser } from "../../../supabase/tests/helpers";
import { createApp } from "./app";
import { supabaseJwtVerifier } from "./auth";
import { createDatabase } from "./db";

describe("GET /api/me (реальные Supabase Auth и Postgres)", () => {
  const db = createDatabase(env.databaseUrl);
  const app = createApp({
    config: { CORS_ORIGINS: ["http://127.0.0.1:8080"], API_RATE_LIMIT_PER_MINUTE: 1000, API_BODY_LIMIT: "1mb", API_TRUST_PROXY_HOPS: 0 },
    logger: pino({ level: "silent" }),
    db,
    verifyToken: supabaseJwtVerifier(env.supabaseUrl),
    version: "test",
  });
  let user: TestUser;

  beforeAll(async () => {
    user = await createUser({ user_name: "octocat", full_name: "The Octocat", avatar_url: "https://example.com/o.png" });
    await db.pool.query("insert into public.credit_ledger (user_id, amount, kind) values ($1, 250, 'grant'), ($1, -50, 'reserve')", [
      user.id,
    ]);
  });

  afterAll(async () => {
    await deleteUser(user.id);
    await db.close();
  });

  it("возвращает профиль и баланс по токену из Supabase Auth", async () => {
    const accessToken = await signIn(user);
    const res = await request(app).get("/api/me").set("authorization", `Bearer ${accessToken}`);
    expect(res.status).toBe(200);
    expect(meResponseSchema.parse(res.body)).toEqual({
      id: user.id,
      email: user.email,
      githubLogin: "octocat",
      displayName: "The Octocat",
      avatarUrl: "https://example.com/o.png",
      credits: { balance: 200 },
    });
  });

  it("без токена: 401", async () => {
    const res = await request(app).get("/api/me");
    expect(res.status).toBe(401);
  });

  it("anon key вместо токена пользователя: 401", async () => {
    const res = await request(app).get("/api/me").set("authorization", `Bearer ${env.anonKey}`);
    expect(res.status).toBe(401);
  });
});
