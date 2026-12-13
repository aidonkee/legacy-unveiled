import { randomUUID } from "node:crypto";
import pg from "pg";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Для интеграционных тестов нужна переменная ${name} (запускайте через npm run test:integration)`);
  return value;
}

export const env = {
  get databaseUrl() {
    return requireEnv("TEST_DATABASE_URL");
  },
  get supabaseUrl() {
    return requireEnv("TEST_SUPABASE_URL");
  },
  get anonKey() {
    return requireEnv("TEST_SUPABASE_ANON_KEY");
  },
  get serviceRoleKey() {
    return requireEnv("TEST_SUPABASE_SERVICE_ROLE_KEY");
  },
};

export interface TestUser {
  id: string;
  email: string;
  password: string;
}

/** Создаёт подтверждённого пользователя через Admin API Supabase Auth (как это делает GoTrue в проде). */
export async function createUser(metadata: Record<string, string> = {}): Promise<TestUser> {
  const email = `rls-${randomUUID()}@example.com`;
  const password = `pw-${randomUUID()}`;
  const response = await fetch(`${env.supabaseUrl}/auth/v1/admin/users`, {
    method: "POST",
    headers: {
      apikey: env.serviceRoleKey,
      authorization: `Bearer ${env.serviceRoleKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ email, password, email_confirm: true, user_metadata: metadata }),
  });
  if (!response.ok) throw new Error(`Не удалось создать пользователя: ${response.status} ${await response.text()}`);
  const body = (await response.json()) as { id: string };
  return { id: body.id, email, password };
}

export async function deleteUser(userId: string): Promise<void> {
  const response = await fetch(`${env.supabaseUrl}/auth/v1/admin/users/${userId}`, {
    method: "DELETE",
    headers: { apikey: env.serviceRoleKey, authorization: `Bearer ${env.serviceRoleKey}` },
  });
  if (!response.ok) throw new Error(`Не удалось удалить пользователя: ${response.status} ${await response.text()}`);
}

export async function signIn(user: TestUser): Promise<string> {
  const response = await fetch(`${env.supabaseUrl}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: env.anonKey, "content-type": "application/json" },
    body: JSON.stringify({ email: user.email, password: user.password }),
  });
  if (!response.ok) throw new Error(`Вход не удался: ${response.status} ${await response.text()}`);
  const body = (await response.json()) as { access_token: string };
  return body.access_token;
}

export function createPool(): pg.Pool {
  return new pg.Pool({ connectionString: env.databaseUrl, max: 4 });
}

/**
 * Выполняет fn от имени пользователя так же, как PostgREST: роль authenticated и claims JWT в транзакции.
 * Транзакция всегда откатывается, если commit не запрошен.
 */
export async function asUser<T>(
  pool: pg.Pool,
  userId: string | null,
  fn: (client: pg.PoolClient) => Promise<T>,
  options: { commit?: boolean } = {},
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("begin");
    if (userId === null) {
      await client.query("set local role anon");
      await client.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ role: "anon" })]);
    } else {
      await client.query("set local role authenticated");
      await client.query("select set_config('request.jwt.claims', $1, true)", [
        JSON.stringify({ sub: userId, role: "authenticated" }),
      ]);
    }
    const result = await fn(client);
    await client.query(options.commit ? "commit" : "rollback");
    return result;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

/** Ожидает ошибку Postgres с заданным SQLSTATE. */
export async function expectPgError(promise: Promise<unknown>, sqlState: string): Promise<void> {
  try {
    await promise;
  } catch (error) {
    const code = (error as { code?: unknown }).code;
    if (code === sqlState) return;
    throw new Error(`Ожидалась ошибка ${sqlState}, получена ${String(code)}: ${(error as Error).message}`);
  }
  throw new Error(`Ожидалась ошибка ${sqlState}, но запрос выполнился успешно`);
}

export const PG = {
  insufficientPrivilege: "42501",
  restrictViolation: "23001",
  checkViolation: "23514",
} as const;
