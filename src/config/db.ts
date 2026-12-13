import { Pool, PoolClient } from "pg";
import { env } from "./env";

const useSsl = !/localhost|127\.0\.0\.1/.test(env.databaseUrl);

export const pool = new Pool({
  connectionString: env.databaseUrl,
  max: 10,
  ssl: useSsl ? { rejectUnauthorized: false } : undefined,
});

// runs queries on one connection and rolls back on failure
export async function withTx<T>(run: (client: PoolClient) => Promise<T>) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await run(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch {
    }
    throw err;
  } finally {
    client.release();
  }
}

