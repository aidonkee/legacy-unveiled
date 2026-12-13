import { afterAll, describe, expect, it } from "vitest";
import { createDatabase } from "./db";

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("Для интеграционных тестов нужна переменная TEST_DATABASE_URL");

describe("createDatabase (реальный Postgres)", () => {
  const db = createDatabase(url);
  afterAll(() => db.close());

  it("ping проходит на доступной базе", async () => {
    await expect(db.ping(1_000)).resolves.toBeUndefined();
  });

  it("ping падает на недоступной базе", async () => {
    const broken = createDatabase("postgresql://postgres:postgres@127.0.0.1:1/postgres");
    await expect(broken.ping(500)).rejects.toThrow();
    await broken.close();
  });
});
