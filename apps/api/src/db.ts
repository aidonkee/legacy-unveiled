import pg from "pg";

export interface Database {
  /** Проверяет соединение с базой. Бросает ошибку, если база недоступна или не ответила за timeoutMs. */
  ping(timeoutMs: number): Promise<void>;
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
    async close() {
      await pool.end();
    },
  };
}
