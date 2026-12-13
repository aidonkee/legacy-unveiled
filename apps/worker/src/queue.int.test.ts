import pg from "pg";
import { pino } from "pino";
import { describe, expect, it } from "vitest";
import { createQueue, QUEUE_SCHEMA } from "./queue";

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("Для интеграционных тестов нужна переменная TEST_DATABASE_URL");

describe("очередь задач (реальный Postgres)", () => {
  it("запускается, создаёт свою схему, принимает и отдаёт задачу, останавливается", async () => {
    const boss = createQueue(url, pino({ level: "silent" }));
    await boss.start();
    try {
      await boss.createQueue("smoke-test");
      const id = await boss.send("smoke-test", { hello: "world" });
      expect(id).toEqual(expect.any(String));
      const [job] = await boss.fetch<{ hello: string }>("smoke-test");
      expect(job?.data).toEqual({ hello: "world" });
      await boss.deleteQueue("smoke-test");
    } finally {
      await boss.stop({ graceful: false, close: true });
    }

    const client = new pg.Client({ connectionString: url });
    await client.connect();
    const { rows } = await client.query("SELECT 1 FROM information_schema.schemata WHERE schema_name = $1", [QUEUE_SCHEMA]);
    await client.end();
    expect(rows).toHaveLength(1);
  });
});
