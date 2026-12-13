import { randomUUID } from "node:crypto";
import type pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asUser, createPool, createUser, deleteUser, env, expectPgError, PG, signIn, type TestUser } from "./helpers";

let pool: pg.Pool;
let alice: TestUser;
let bob: TestUser;
let aliceProjectId: string;

const SHA = "a".repeat(64);

beforeAll(async () => {
  pool = createPool();
  alice = await createUser({ user_name: "alice-gh", full_name: "Alice A", avatar_url: "https://example.com/a.png" });
  bob = await createUser({ user_name: "bob-gh" });
  aliceProjectId = await asUser(
    pool,
    alice.id,
    async (c) => {
      const { rows } = await c.query<{ id: string }>(
        "insert into public.projects (owner_id, name) values ($1, 'legacy shop') returning id",
        [alice.id],
      );
      return rows[0]!.id;
    },
    { commit: true },
  );
});

afterAll(async () => {
  for (const user of [alice, bob]) {
    if (user) await deleteUser(user.id).catch(() => undefined);
  }
  await pool.end();
});

describe("регистрация (триггер handle_new_user)", () => {
  it("создаёт профиль из метаданных GitHub и счёт кредитов", async () => {
    const { rows } = await pool.query(
      "select p.github_login, p.display_name, p.avatar_url, (select count(*)::int from public.credit_accounts a where a.user_id = p.id) as accounts from public.profiles p where p.id = $1",
      [alice.id],
    );
    expect(rows[0]).toEqual({
      github_login: "alice-gh",
      display_name: "Alice A",
      avatar_url: "https://example.com/a.png",
      accounts: 1,
    });
  });
});

describe("проекты", () => {
  it("владелец видит свой проект, чужой пользователь не видит", async () => {
    const own = await asUser(pool, alice.id, (c) => c.query("select id from public.projects"));
    expect(own.rows.map((r) => r.id)).toEqual([aliceProjectId]);
    const foreign = await asUser(pool, bob.id, (c) => c.query("select id from public.projects where id = $1", [aliceProjectId]));
    expect(foreign.rowCount).toBe(0);
  });

  it("чужой пользователь не может изменить или удалить проект", async () => {
    const updated = await asUser(pool, bob.id, (c) =>
      c.query("update public.projects set name = 'hacked' where id = $1", [aliceProjectId]),
    );
    expect(updated.rowCount).toBe(0);
    const deleted = await asUser(pool, bob.id, (c) => c.query("delete from public.projects where id = $1", [aliceProjectId]));
    expect(deleted.rowCount).toBe(0);
    const { rows } = await pool.query("select name from public.projects where id = $1", [aliceProjectId]);
    expect(rows[0]?.name).toBe("legacy shop");
  });

  it("нельзя создать проект от имени другого пользователя", async () => {
    await expectPgError(
      asUser(pool, bob.id, (c) => c.query("insert into public.projects (owner_id, name) values ($1, 'x')", [alice.id])),
      PG.insufficientPrivilege,
    );
  });

  it("нельзя создать проект сразу в статусе ready и нельзя менять статус самому", async () => {
    await expectPgError(
      asUser(pool, alice.id, (c) =>
        c.query("insert into public.projects (owner_id, name, status) values ($1, 'x', 'ready')", [alice.id]),
      ),
      PG.insufficientPrivilege,
    );
    await expectPgError(
      asUser(pool, alice.id, (c) => c.query("update public.projects set status = 'ready' where id = $1", [aliceProjectId])),
      PG.insufficientPrivilege,
    );
  });

  it("владелец может переименовать свой проект", async () => {
    const result = await asUser(pool, alice.id, (c) =>
      c.query("update public.projects set name = 'renamed' where id = $1", [aliceProjectId]),
    );
    expect(result.rowCount).toBe(1);
  });

  it("anon не имеет доступа к проектам", async () => {
    await expectPgError(asUser(pool, null, (c) => c.query("select * from public.projects")), PG.insufficientPrivilege);
  });
});

describe("источники проекта", () => {
  it("чужой пользователь не может добавить источник к чужому проекту", async () => {
    await expectPgError(
      asUser(pool, bob.id, (c) =>
        c.query("insert into public.project_sources (project_id, kind, github_owner, github_repo) values ($1, 'github', 'o', 'r')", [
          aliceProjectId,
        ]),
      ),
      PG.insufficientPrivilege,
    );
  });

  it("владелец добавляет источник, но не может подставить commit_sha", async () => {
    const ok = await asUser(pool, alice.id, (c) =>
      c.query("insert into public.project_sources (project_id, kind, github_owner, github_repo) values ($1, 'github', 'o', 'r')", [
        aliceProjectId,
      ]),
    );
    expect(ok.rowCount).toBe(1);
    await expectPgError(
      asUser(pool, alice.id, (c) =>
        c.query(
          "insert into public.project_sources (project_id, kind, github_owner, github_repo, commit_sha) values ($1, 'github', 'o', 'r', $2)",
          [aliceProjectId, "b".repeat(40)],
        ),
      ),
      PG.insufficientPrivilege,
    );
  });
});

describe("результаты воркера (файлы проекта)", () => {
  let fileId: string;

  beforeAll(async () => {
    const { rows } = await pool.query<{ id: string }>(
      "insert into public.project_files (project_id, path, language, encoding, size_bytes, line_count, sha256, content) values ($1, 'index.php', 'php', 'utf-8', 5, 1, $2, '<?php') returning id",
      [aliceProjectId, SHA],
    );
    fileId = rows[0]!.id;
  });

  it("владелец читает файлы своего проекта, чужой не видит", async () => {
    const own = await asUser(pool, alice.id, (c) => c.query("select id from public.project_files"));
    expect(own.rows.map((r) => r.id)).toContain(fileId);
    const foreign = await asUser(pool, bob.id, (c) => c.query("select id from public.project_files where id = $1", [fileId]));
    expect(foreign.rowCount).toBe(0);
  });

  it("пользователь не может сам записывать результаты анализа", async () => {
    await expectPgError(
      asUser(pool, alice.id, (c) =>
        c.query(
          "insert into public.project_files (project_id, path, language, encoding, size_bytes, line_count, sha256, content) values ($1, 'x.php', 'php', 'utf-8', 1, 1, $2, 'x')",
          [aliceProjectId, SHA],
        ),
      ),
      PG.insufficientPrivilege,
    );
    await expectPgError(
      asUser(pool, alice.id, (c) => c.query("update public.project_files set content = 'x' where id = $1", [fileId])),
      PG.insufficientPrivilege,
    );
  });
});

describe("кредиты", () => {
  beforeAll(async () => {
    await pool.query(
      "insert into public.credit_ledger (user_id, amount, kind, idempotency_key) values ($1, 100, 'grant', $2)",
      [alice.id, `test-${randomUUID()}`],
    );
  });

  it("пользователь видит только свой журнал", async () => {
    const own = await asUser(pool, alice.id, (c) => c.query("select amount from public.credit_ledger"));
    expect(own.rows.map((r) => Number(r.amount))).toEqual([100]);
    const foreign = await asUser(pool, bob.id, (c) => c.query("select amount from public.credit_ledger"));
    expect(foreign.rowCount).toBe(0);
  });

  it("пользователь не может начислить себе кредиты", async () => {
    await expectPgError(
      asUser(pool, alice.id, (c) =>
        c.query("insert into public.credit_ledger (user_id, amount, kind) values ($1, 1000000, 'grant')", [alice.id]),
      ),
      PG.insufficientPrivilege,
    );
  });

  it("журнал неизменяем даже для серверной роли", async () => {
    await expectPgError(pool.query("update public.credit_ledger set amount = 1 where user_id = $1", [alice.id]), PG.restrictViolation);
    await expectPgError(pool.query("delete from public.credit_ledger where user_id = $1", [alice.id]), PG.restrictViolation);
  });

  it("удаление пользователя удаляет его счёт и журнал каскадом", async () => {
    const temp = await createUser();
    await pool.query("insert into public.credit_ledger (user_id, amount, kind) values ($1, 5, 'grant')", [temp.id]);
    await deleteUser(temp.id);
    const { rows } = await pool.query("select count(*)::int as n from public.credit_ledger where user_id = $1", [temp.id]);
    expect(rows[0]?.n).toBe(0);
  });
});

describe("чат", () => {
  let threadId: string;

  beforeAll(async () => {
    threadId = await asUser(
      pool,
      alice.id,
      async (c) => {
        const { rows } = await c.query<{ id: string }>(
          "insert into public.chat_threads (project_id, owner_id, title) values ($1, $2, 'Вопрос') returning id",
          [aliceProjectId, alice.id],
        );
        return rows[0]!.id;
      },
      { commit: true },
    );
  });

  it("владелец пишет сообщение пользователя в свой тред", async () => {
    const result = await asUser(pool, alice.id, (c) =>
      c.query("insert into public.chat_messages (thread_id, project_id, owner_id, role, content) values ($1, $2, $3, 'user', 'Что делает этот код?')", [
        threadId,
        aliceProjectId,
        alice.id,
      ]),
    );
    expect(result.rowCount).toBe(1);
  });

  it("пользователь не может подделать ответ ассистента", async () => {
    await expectPgError(
      asUser(pool, alice.id, (c) =>
        c.query("insert into public.chat_messages (thread_id, project_id, owner_id, role, content) values ($1, $2, $3, 'assistant', 'fake')", [
          threadId,
          aliceProjectId,
          alice.id,
        ]),
      ),
      PG.insufficientPrivilege,
    );
  });

  it("чужой пользователь не может писать в чужой тред", async () => {
    await expectPgError(
      asUser(pool, bob.id, (c) =>
        c.query("insert into public.chat_messages (thread_id, project_id, owner_id, role, content) values ($1, $2, $3, 'user', 'hi')", [
          threadId,
          aliceProjectId,
          bob.id,
        ]),
      ),
      PG.insufficientPrivilege,
    );
  });
});

describe("через PostgREST с настоящим JWT", () => {
  it("каждый пользователь получает только свои проекты", async () => {
    const [aliceToken, bobToken] = await Promise.all([signIn(alice), signIn(bob)]);
    const fetchProjects = async (token: string) => {
      const response = await fetch(`${env.supabaseUrl}/rest/v1/projects?select=id`, {
        headers: { apikey: env.anonKey, authorization: `Bearer ${token}` },
      });
      expect(response.status).toBe(200);
      return ((await response.json()) as { id: string }[]).map((row) => row.id);
    };
    expect(await fetchProjects(aliceToken)).toEqual([aliceProjectId]);
    expect(await fetchProjects(bobToken)).toEqual([]);
  });

  it("без токена пользователя (только anon key) таблицы недоступны", async () => {
    const response = await fetch(`${env.supabaseUrl}/rest/v1/projects?select=id`, {
      headers: { apikey: env.anonKey, authorization: `Bearer ${env.anonKey}` },
    });
    expect(response.status).toBe(401);
  });
});
