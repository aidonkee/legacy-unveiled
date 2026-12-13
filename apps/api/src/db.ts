import pg from "pg";

export interface Database {
  /** Проверяет соединение с базой. Бросает ошибку, если база недоступна или не ответила за timeoutMs. */
  ping(timeoutMs: number): Promise<void>;
  /**
   * Выполняет fn в транзакции от имени пользователя: роль authenticated и claims JWT, как в PostgREST.
   * Политики RLS действуют так же, как для запросов из браузера. Ошибка внутри fn откатывает транзакцию.
   */
  withUser<T>(userId: string, fn: (client: pg.PoolClient) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

export function createDatabase(connectionString: string): Database & { pool: pg.Pool } {
  const pool = new pg.Pool({ connectionString, max: 10, connectionTimeoutMillis: 5_000 });

  return {
    pool,
    async ping(timeoutMs) {
      const client = await pool.connect();
      try {
        await client.query(`SET statement_timeout = ${Math.max(1, Math.floor(timeoutMs))}`);
        await client.query("SELECT 1");
      } finally {
        client.release();
      }
    },
    async withUser(userId, fn) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query("SET LOCAL ROLE authenticated");
        await client.query("SELECT set_config('request.jwt.claims', $1, true)", [
          JSON.stringify({ sub: userId, role: "authenticated" }),
        ]);
        const result = await fn(client);
        await client.query("COMMIT");
        return result;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    },
    async close() {
      await pool.end();
    },
  };
}
