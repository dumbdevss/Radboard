import "server-only";
import { Pool, type PoolClient, type QueryResultRow } from "pg";

/**
 * One small connection pool to Neon (the pooled DATABASE_URL), reused across hot reloads in dev.
 * Neon's free compute sleeps after 5 idle minutes; the first query after that waits about half a
 * second while it wakes, so the timeout below leaves plenty of room.
 */
const globalForDb = globalThis as unknown as { radboardPool?: Pool };

function pool(): Pool {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  globalForDb.radboardPool ??= new Pool({
    connectionString: strictSsl(process.env.DATABASE_URL),
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 15_000,
  });
  return globalForDb.radboardPool;
}

/** Neon URLs say sslmode=require; pg treats that as verify-full and warns. Ask for verify-full explicitly (same behaviour). */
export const strictSsl = (url: string) => url.replace(/([?&])sslmode=(require|prefer|verify-ca)\b/, "$1sslmode=verify-full");

export const dbConfigured = () => !!process.env.DATABASE_URL;

export async function query<T extends QueryResultRow>(text: string, values: unknown[] = []): Promise<T[]> {
  const { rows } = await pool().query<T>(text, values);
  return rows;
}

/** Runs fn inside one transaction, rolling back if it throws. */
export async function transaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool().connect();
  try {
    await client.query("begin");
    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
